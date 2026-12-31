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
const step = workflow
  .split("- name: Merge, unless a person should decide\n        run: |\n")[1]
  .split("\n      # A merge made with GITHUB_TOKEN")[0]
  .replace(/^ {10}/gm, "");

// Stands in for GitHub's CLI: picks the answer by URL and applies --jq to it.
const GH = `#!/bin/sh
[ "$1" = pr ] && { echo MERGED; exit; }
for query; do :; done
case "$*" in
  *graphql*) name=threads ;;
  *check-runs*) name=sourcery ;;
  */files*) name=files ;;
  */pulls/1/commits*) name=commits ;;
  */reviews/9*) name=approval ;;
  */reviews*) name=reviews ;;
  */comments*) name=comments ;;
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
const assessment = (verdict) =>
  bot("sourcery-ai", `### Sourcery assessment\n\n**${verdict}** Why.`, "old");
const asks = assessment("Needs a human reviewer.");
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
const sourcery = (conclusion) => ({
  check_runs: [
    { app: { slug: "sourcery-ai" }, status: "completed", conclusion },
  ],
});

function merge(answers) {
  const dir = mkdtempSync(join(tmpdir(), "merge-approved-"));
  const all = {
    sourcery: sourcery("success"),
    threads: threads(true),
    files: [{ filename: "src/a.ts" }],
    commits: [{ author: { login: "owner" } }],
    approval: { state: "APPROVED" },
    reviews: [approved],
    comments: [],
    tested: { parents: [{ sha: "base" }, { sha: "head" }] },
    live: { object: { sha: "base" } },
    pr: { commits: 1, base: { ref: "main" } },
    ...answers,
  };
  for (const [name, answer] of Object.entries(all)) {
    writeFileSync(join(dir, `${name}.json`), JSON.stringify(answer));
  }
  writeFileSync(join(dir, "gh"), GH, { mode: 0o755 });
  writeFileSync(join(dir, "step.sh"), step);
  try {
    return execFileSync("bash", ["-e", join(dir, "step.sh")], {
      encoding: "utf8",
      stdio: "pipe",
      env: {
        ...process.env,
        PATH: dir + delimiter + process.env.PATH,
        GH_REPO: "owner/repo",
        PR: "1",
        REVIEW: "9",
        SHA: "head",
        BASE: "main",
        GITHUB_SHA: "tested",
      },
    });
  } catch (error) {
    return error.stdout + error.stderr;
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
  ])("merges when %s", (_, answers) => {
    expect(merge(answers)).toContain("MERGED");
  });

  it.each([
    ["needs a human", { reviews: [asks, approved] }],
    [
      "needs a human",
      { reviews: [asks, bot("sourcery-ai", "1 issue"), approved] },
    ],
    ["'failure'", { sourcery: sourcery("failure") }],
    ["open review threads", { threads: threads(true, false) }],
    ["review rules", { files: [{ filename: "AGENTS.md" }] }],
    ["withdrawn", { approval: { state: "DISMISSED" } }],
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
  });
});
