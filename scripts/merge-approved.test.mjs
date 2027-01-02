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
[ "$*" = "pr merge 1 --merge --match-head-commit $SHA" ] && { echo MERGED; exit; }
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
  *"/pulls -f state=open"*) name=pulls ;;
  */compare/*) name=compare ;;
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

const bot = (login, body, commit_id = "head", state = "COMMENTED", id = 5) => ({
  id,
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
// Who closed each thread of CodeRabbit's review 5, or null while it is open.
const threads = (...closers) => ({
  data: {
    repository: {
      pullRequest: {
        reviewThreads: {
          nodes: closers.map((login) => ({
            isResolved: login !== null,
            resolvedBy: login && { login },
            comments: {
              nodes: [
                {
                  author: { login: "coderabbitai" },
                  pullRequestReview: { databaseId: 5 },
                },
              ],
            },
          })),
        },
      },
    },
  },
});
const AGENT = "github-actions[bot]";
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

function merge(answers, review = "9", step = mergeStep, { cwd, env } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "merge-approved-"));
  const all = {
    sourcery: sourcery("success"),
    coderabbit: coderabbit("success"),
    threads: threads(AGENT),
    files: [{ filename: "src/a.ts" }],
    commits: [{ author: { login: "owner" } }],
    approval: { state: "APPROVED", commit_id: "head" },
    reviews: [approved],
    comments: [],
    timeline: [{ event: "committed" }, { event: "reviewed" }],
    tested: { parents: [{ sha: "base" }, { sha: "head" }] },
    live: { object: { sha: "base" } },
    compare: { behind_by: 0 },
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
      cwd,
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
        GITHUB_EVENT_NAME: "pull_request",
        ...env,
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
    ["open review threads", { threads: threads(AGENT, null) }],
    ["review rules", { files: [{ filename: "AGENTS.md" }] }],
    ["withdrawn", { approval: { state: "DISMISSED" } }],
    ["target branch", { timeline: [{ event: "base_ref_changed" }] }],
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

  it("waits for the next attempt when main changed during CI", () => {
    const output = merge({ live: { object: { sha: "newer" } } });
    expect(output).toContain("Not merging yet: main or this PR changed");
    expect(output).not.toContain("MERGED");
    // Nothing starts it again for another target branch.
    const other = merge(
      { live: { object: { sha: "newer" } } },
      "9",
      mergeStep,
      { env: { BASE: "release" } },
    );
    expect(other).toContain("Not merging: release or this PR changed");
    expect(other).not.toContain("MERGED");
  });

  it("merges a branch tested by itself only if it has all of main", () => {
    const onBranch = (behind_by) =>
      merge({ compare: { behind_by } }, "9", mergeStep, {
        env: { GITHUB_SHA: "head" },
      });
    expect(onBranch(0)).toContain("MERGED");
    expect(onBranch(1)).toContain("Not merging yet");
  });

  it("accepts an approval after objections only if CodeRabbit withdrew them", () => {
    const objection = bot("coderabbitai", "", "head", "CHANGES_REQUESTED");
    const reviews = [objection, approved];
    const CODERABBIT = "coderabbitai[bot]";
    const closedBy = (...closers) =>
      merge({ reviews, threads: threads(...closers) });
    expect(closedBy(CODERABBIT, CODERABBIT)).toContain("MERGED");
    for (const closers of [[], [AGENT], ["owner"], [CODERABBIT, AGENT]]) {
      expect(closedBy(...closers)).toContain("didn't withdraw them");
    }
    // Merging main in doesn't hide them.
    const onMerge = (...all) =>
      merge({ reviews: all, threads: threads(AGENT) }, "9", mergeStep, {
        env: { SHA: "merge", GITHUB_SHA: "merge" },
      });
    expect(onMerge(...reviews)).toContain("didn't withdraw them");
    // Of other commits, only objections made after the approval count.
    const between = (id) =>
      onMerge(bot("coderabbitai", "", "between", "CHANGES_REQUESTED", id));
    expect(between(10)).toContain("didn't withdraw them");
    expect(between(8)).toContain("MERGED");
  });

  describe("an approval of an earlier commit", () => {
    // Runs the fallback step in a repository where main moved on after the
    // approval, and `change` then adds to the branch.
    function carry(change, { state = "APPROVED", env = {}, pulls = [] } = {}) {
      const cwd = mkdtempSync(join(tmpdir(), "carry-"));
      const git = (...args) =>
        execFileSync(
          "git",
          ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args],
          { cwd, encoding: "utf8", stdio: "pipe" },
        ).trim();
      const commit = (file) => {
        writeFileSync(join(cwd, file), "text\n");
        git("add", ".");
        git("commit", "-qm", file);
      };
      try {
        git("init", "-qb", "main");
        commit("start");
        git("checkout", "-qb", "feature");
        commit("feature");
        const reviewed = git("rev-parse", "HEAD");
        git("checkout", "-q", "main");
        commit("other");
        git("update-ref", "refs/remotes/origin/main", "main");
        git("checkout", "-q", "feature");
        change({ git, commit, cwd });
        return merge(
          { reviews: [bot("coderabbitai", "", reviewed, state)], pulls },
          "",
          fallbackStep,
          { cwd, env: { SHA: git("rev-parse", "HEAD"), ...env } },
        );
      } finally {
        rmSync(cwd, { recursive: true, force: true });
      }
    }
    const mergeMain = ({ git }) => git("merge", "-q", "--no-edit", "main");

    it("still holds after only main was merged in", () => {
      const output = carry(mergeMain);
      expect(output).toContain("needed=true");
      expect(output).toMatch(/^review=5$/m);
    });

    it("doesn't hold once it was withdrawn", () => {
      for (const state of ["CHANGES_REQUESTED", "DISMISSED"]) {
        const output = carry(mergeMain, { state });
        expect(output).toContain("CodeRabbit hasn't approved this");
        expect(output).not.toContain("needed=true");
      }
    });

    it.each([
      ["a new commit", ({ commit }) => commit("more")],
      [
        "a merge with something added",
        ({ git, cwd }) => {
          git("merge", "-q", "--no-commit", "--no-ff", "main");
          writeFileSync(join(cwd, "feature"), "changed\n");
          git("add", ".");
          git("commit", "-qm", "merge");
        },
      ],
      [
        "a merge of another branch",
        ({ git, commit }) => {
          git("checkout", "-qb", "side", "main");
          commit("side");
          git("checkout", "-q", "feature");
          git("merge", "-q", "--no-edit", "side");
        },
      ],
    ])("doesn't cover %s", (_, change) => {
      const output = carry(change);
      expect(output).toContain("new code since CodeRabbit's approval");
      expect(output).not.toContain("needed=true");
    });

    it("covers the approved commit itself, unless its own run merges it", () => {
      const nothing = () => {};
      const byHand = { env: { GITHUB_EVENT_NAME: "workflow_dispatch" } };
      const output = carry(nothing, byHand);
      expect(output).toContain("needed=true");
      expect(output).toMatch(/^review=5$/m);
      const onPush = carry(nothing);
      expect(onPush).toContain("The approval starts the merge itself");
      expect(onPush).not.toContain("needed=true");
    });

    it("finds the branch's pull request when started by hand", () => {
      const env = { PR: "", GITHUB_REF_NAME: "feature" };
      const pull = (draft) => ({
        number: 7,
        draft,
        head: { ref: "feature", repo: { full_name: "owner/repo" } },
        base: { ref: "main" },
      });
      const output = carry(mergeMain, { env, pulls: [pull(false)] });
      expect(output).toContain("pr=7\nbase=main");
      expect(output).toContain("needed=true");
      const other = { ...pull(false), head: { ...pull(false).head, ref: "x" } };
      expect(carry(mergeMain, { env, pulls: [other] })).toContain(
        "no open pull request",
      );
      const draft = carry(mergeMain, { env, pulls: [pull(true)] });
      expect(draft).toContain("only a draft");
      expect(draft).not.toContain("needed=true");
      const two = carry(mergeMain, { env, pulls: [pull(false), pull(false)] });
      expect(two).toContain("several open pull requests");
      expect(two).not.toContain("needed=true");
    });
  });

  it("starts CI and the other updates only after a merge", () => {
    const after = workflow.split(
      "- if: steps.merge.outputs.merged == 'true'\n",
    )[1];
    expect(after).toContain("gh workflow run ci.yml");
    expect(after).toContain("gh workflow run update-prs.yml");
    expect(workflow.match(/gh workflow run/g)).toHaveLength(2);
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

// Needs only bash, so it runs everywhere.
it.each([
  ["nothing", "main", "", 0, ["ci.yml", "update-prs.yml"]],
  ["CI", "main", "ci.yml", 1, ["ci.yml", "update-prs.yml"]],
  ["the updates", "main", "update-prs.yml", 1, ["ci.yml", "update-prs.yml"]],
  ["nothing, for another branch", "release", "", 0, ["ci.yml"]],
])(
  "starts the rest after a merge when this fails: %s",
  (_, BASE, FAILS, status, started) => {
    const step = workflow
      .split("- if: steps.merge.outputs.merged == 'true'\n        run: |\n")[1]
      .replace(/^ {10}/gm, "");
    const gh = 'gh() { echo "$3"; [ "$3" != "$FAILS" ]; }\n';
    const run = spawnSync("bash", ["-e", "-c", gh + step], {
      encoding: "utf8",
      env: { ...process.env, BASE, FAILS },
    });
    expect(run.stdout.trim().split("\n")).toEqual(started);
    expect(run.status).toBe(status);
  },
);
