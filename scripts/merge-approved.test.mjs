import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it } from "vitest";

// Runs the merge step of merge-approved.yml against made-up GitHub answers.
const workflow = readFileSync(
  new URL("../.github/workflows/merge-approved.yml", import.meta.url),
  "utf8",
).replaceAll("\r\n", "\n");
const script = (start, end) =>
  workflow
    .split(`${start}\n        run: |\n`)[1]
    .split(end)[0]
    .replace(/^ {10}/gm, "");
const mergeStep = script(
  "- name: Merge, unless a person should decide\n        id: merge",
  "\n      # A merge made with GITHUB_TOKEN",
);
const fallbackStep = script("- id: wait", "\n  # Runs again here");

// Stands in for GitHub's CLI: picks the answer by URL and applies --jq to it.
const GH = `#!/bin/sh
[ "$*" = "pr merge 1 --merge --match-head-commit head" ] && { echo MERGED; exit; }
for query; do :; done
case "$*" in
  *graphql*) name=threads ;;
  *check_name=CodeRabbit*) name=coderabbit ;;
  *check_name=Sourcery*)
    name=sourcery
    # The answer to every request after the first, if it changed.
    [ -f "$(dirname "$0")/asked" ] && [ -f "$(dirname "$0")/rerun.json" ] && name=rerun
    touch "$(dirname "$0")/asked" ;;
  */files*) name=files ;;
  */pulls/1/commits*) name=commits ;;
  */reviews/9*) name=approval ;;
  */reviews*) name=reviews ;;
  */comments*) name=comments ;;
  */timeline*) name=timeline ;;
  */commits/tested*) name=tested ;;
  */git/ref/*) name=live ;;
  *) name=pr ;;
esac
jq -r "$query" "$(dirname "$0")/$name.json"
`;

const bot = (login, body, commit_id = "head", state = "COMMENTED") => ({
  user: { login: `${login}[bot]`, type: "Bot" },
  author_association: "NONE",
  body,
  commit_id,
  state,
});
const approved = bot("coderabbitai", "", "head", "APPROVED");
const assessment = (verdict, commit_id = "old") =>
  bot(
    "sourcery-ai",
    `### Sourcery assessment\n\n**${verdict}** Why.`,
    commit_id,
  );
const asks = assessment("Needs a human reviewer.");
// CodeRabbit's check passes when it is out of credit.
const outOfCredit = {
  check_runs: [
    {
      id: 1,
      app: { slug: "coderabbitai" },
      conclusion: "success",
      output: { title: "Review rate limited" },
    },
  ],
};
const threads = (...resolved) => ({
  data: {
    repository: {
      pullRequest: {
        reviewThreads: {
          nodes: resolved.map((isResolved) => ({ isResolved })),
        },
      },
    },
  },
});
// Each conclusion is one run of the check, oldest first. null is still running.
const runs = (slug, conclusions) => ({
  check_runs: conclusions.map((conclusion, id) => ({
    id,
    app: { slug },
    conclusion,
    output: { title: "Finished" },
  })),
});
const sourcery = (...conclusions) => runs("sourcery-ai", conclusions);
const coderabbit = (...conclusions) => runs("coderabbitai", conclusions);

function merge(answers, review = "9", step = mergeStep) {
  const dir = mkdtempSync(join(tmpdir(), "merge-approved-"));
  const all = {
    sourcery: sourcery("success"),
    coderabbit: coderabbit("success"),
    threads: threads(true),
    files: [{ filename: "src/a.ts" }],
    commits: [{ author: { login: "owner" } }],
    approval: { state: "APPROVED" },
    reviews: [approved],
    comments: [],
    timeline: [{ event: "committed" }, { event: "reviewed" }],
    tested: { parents: [{ sha: "base" }, { sha: "head" }] },
    live: { object: { sha: "base" } },
    pr: { commits: 1, base: { ref: "main" } },
    ...answers,
  };
  for (const [name, answer] of Object.entries(all)) {
    writeFileSync(join(dir, `${name}.json`), JSON.stringify(answer));
  }
  writeFileSync(join(dir, "gh"), GH, { mode: 0o755 });
  writeFileSync(join(dir, "output"), "");
  writeFileSync(join(dir, "step.sh"), step);
  writeFileSync(join(dir, "no-sleep.sh"), "sleep() { :; }\n");
  try {
    const log = execFileSync("bash", ["-e", join(dir, "step.sh")], {
      encoding: "utf8",
      stdio: "pipe",
      env: {
        ...process.env,
        // Keeps the wait for a running review from taking 20 minutes.
        BASH_ENV: join(dir, "no-sleep.sh"),
        PATH: dir + delimiter + process.env.PATH,
        GH_REPO: "owner/repo",
        PR: "1",
        REVIEW: review,
        GITHUB_OUTPUT: join(dir, "output"),
        SHA: "head",
        BASE: "main",
        GITHUB_SHA: "tested",
      },
    });
    return log + readFileSync(join(dir, "output"), "utf8");
  } catch (error) {
    return `FAILED\n${error.stdout}${error.stderr}`;
  } finally {
    rmSync(dir, { recursive: true });
  }
}

// Needs bash and jq. CI has both, so there it never skips.
const runnable =
  process.env.CI || spawnSync("bash", ["-c", "jq --version"]).status === 0;

// Each case starts dozens of processes, which is slow on Windows.
describe.skipIf(!runnable)("merge-approved.yml", { timeout: 60_000 }, () => {
  it.each([
    ["everything passed", {}],
    [
      "Sourcery no longer asks for a person",
      { reviews: [asks, assessment("Fine."), approved] },
    ],
    [
      "a Sourcery review has no text",
      { reviews: [bot("sourcery-ai", null), approved] },
    ],
    ["Sourcery timed out", { sourcery: sourcery("timed_out") }],
    ["Sourcery is out of credit", { sourcery: sourcery("skipped") }],
    [
      "a failed review was run again",
      { sourcery: sourcery("failure", "success") },
    ],
    ["Sourcery never started", { sourcery: { check_runs: [] } }],
  ])("merges when %s", (_, answers) => {
    const output = merge(answers);
    expect(output).toContain("MERGED");
    // CI on the base branch starts only after a merge.
    expect(output).toContain("merged=true");
  });

  it.each([
    ["skipped", ["skipped"], true],
    ["missing", [], true],
    ["successful", ["success"], false],
    ["failed", ["failure"], false],
    ["unfinished", [null], false],
  ])("Sourcery stands in when CodeRabbit is %s: %s", (_, states, needed) => {
    const output = merge(
      { coderabbit: coderabbit(...states) },
      "",
      fallbackStep,
    );
    expect(output.includes("needed=true")).toBe(needed);
    // Nothing restarts this by itself, so it has to be visible.
    expect(output.includes("still reviewing")).toBe(states[0] === null);
  });

  it("Sourcery stands in when CodeRabbit's check passes without a review", () => {
    const answers = { coderabbit: outOfCredit };
    expect(merge(answers, "", fallbackStep)).toContain("needed=true");
    expect(merge(answers)).toContain("no reviewer has reviewed all of it");
  });

  it("does nothing when another run already merged it", () => {
    const output = merge({ pr: { merged: true } });
    expect(output).toContain("Already merged");
    // Its CI may not have started.
    expect(output).toContain("merged=true");
    expect(output).not.toContain("MERGED");
  });

  it("needs one reviewer to have reviewed all of it", () => {
    const reviews = [assessment("Fine.", "head")];
    expect(merge({ reviews }, "")).toContain("MERGED");
    // After a push, Sourcery's check passes without a new full review.
    const older = [assessment("Fine."), bot("sourcery-ai", "Thanks.")];
    expect(merge({ reviews: older }, "")).toContain("no reviewer has reviewed");
    const neither = merge({ reviews, sourcery: sourcery("skipped") }, "");
    expect(neither).toContain("no reviewer has reviewed");
    expect(neither).not.toContain("MERGED");
    const rerun = sourcery("success", "skipped");
    expect(merge({ reviews, rerun }, "")).toContain("no reviewer has reviewed");
    // CodeRabbit objected before it ran out.
    const objection = bot("coderabbitai", "", "head", "CHANGES_REQUESTED");
    expect(merge({ reviews: [...reviews, objection] }, "")).toContain(
      "asked for changes",
    );
  });

  it.each([
    ["needs a human", { reviews: [asks, approved] }],
    [
      "needs a human",
      { reviews: [asks, bot("sourcery-ai", "1 issue"), approved] },
    ],
    ["'failure'", { sourcery: sourcery("failure") }],
    ["'running'", { sourcery: sourcery(null) }],
    ["'running'", { sourcery: sourcery("success", null) }],
    ["a review is 'running'", { coderabbit: coderabbit("skipped", null) }],
    ["open review threads", { threads: threads(true, false) }],
    ["review rules", { files: [{ filename: "AGENTS.md" }] }],
    ["withdrawn", { approval: { state: "DISMISSED" } }],
    ["target branch", { timeline: [{ event: "base_ref_changed" }] }],
    ["changed after CI", { live: { object: { sha: "newer" } } }],
    [
      "without access",
      {
        comments: [{ user: { type: "User" }, author_association: "NONE" }],
      },
    ],
  ])("leaves it to a person: %s", (reason, answers) => {
    const output = merge(answers);
    expect(output).toContain(`Not merging: `);
    expect(output).toContain(reason);
    expect(output).not.toContain("MERGED");
    expect(output).not.toContain("merged=true");
    expect(output).not.toContain("FAILED");
  });

  it("starts CI on the base branch only after a merge", () => {
    expect(workflow).toContain(
      "- if: steps.merge.outputs.merged == 'true'\n        run: gh workflow run ci.yml",
    );
    expect(workflow.match(/gh workflow run/g)).toHaveLength(1);
  });

  it.each([
    ["the pull request", { pr: "error" }],
    ["its files", { files: null }],
    ["the approval", { approval: "error" }],
    ["the target branch", { live: "error" }],
  ])("fails when it can't read %s", (_, answers) => {
    const output = merge(answers);
    expect(output).toContain("FAILED");
    expect(output).not.toContain("MERGED");
  });
});
