import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { expect, it } from "vitest";

// Runs the step of update-prs.yml against made-up GitHub answers.
const step = readFileSync(
  new URL("../.github/workflows/update-prs.yml", import.meta.url),
  "utf8",
)
  .replaceAll("\r\n", "\n")
  .split("- run: |\n")[1]
  .replace(/^ {10}/gm, "");

// Stands in for GitHub's CLI. The branch's name says how its update goes.
const GH = `#!/bin/sh
case "$*" in
  *pulls?state=open*) cat "$(dirname "$0")/branches" ;;
  *base=behind*) echo abc123 ;;
  *base=current* | *base=untested* | *base=skipped* | *base=unreadable*) ;;
  *base=conflict*) echo "gh: Merge conflict (HTTP 409)" >&2; exit 1 ;;
  *base=broken*) echo "gh: Server Error (HTTP 502)" >&2; exit 1 ;;
  *base=refused*) echo "gh: refusing to update workflow (HTTP 409)" >&2; exit 1 ;;
  */commits/sha-untested/*) echo 0 ;;
  */commits/sha-unreadable/*) exit 1 ;;
  */commits/sha-skipped/*) echo '{"check_runs":[{"conclusion":"skipped"}]}' | jq "$4" ;;
  */commits/sha-*) echo 1 ;;
  "workflow run ci.yml --ref behind-no-ci") exit 1 ;;
  "workflow run merge-approved.yml --ref behind-no-merge") exit 1 ;;
  "workflow run merge-approved.yml --ref "*) echo "Merge for $5" ;;
  "workflow run ci.yml --ref "*) echo "CI for $5" ;;
  *) echo "unexpected: $*" >&2; exit 1 ;;
esac
`;

function update(...branches) {
  const dir = mkdtempSync(join(tmpdir(), "update-prs-"));
  try {
    writeFileSync(join(dir, "gh"), GH, { mode: 0o755 });
    writeFileSync(
      join(dir, "branches"),
      branches.map((name) => `sha-${name} ${name}`).join("\n"),
    );
    writeFileSync(join(dir, "step.sh"), step);
    const run = spawnSync("bash", ["-e", join(dir, "step.sh")], {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: dir + delimiter + process.env.PATH,
        GH_REPO: "owner/repo",
      },
    });
    return { status: run.status, output: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

it("starts CI and a merge only for a branch that got new code", () => {
  const { status, output } = update("current", "behind");
  expect(status).toBe(0);
  expect(output).toContain("CI for behind");
  expect(output).toContain("Merge for behind");
  expect(output).not.toMatch(/for current/);
});

it("warns about a conflict without failing, and goes on", () => {
  const { status, output } = update("conflict", "behind");
  expect(status).toBe(0);
  expect(output).toContain("::warning::conflict conflicts with main");
  expect(output).toContain("CI for behind");
});

it.each(["broken", "refused", "behind-no-ci", "unreadable"])(
  "fails when a request fails, after trying the others: %s",
  (branch) => {
    const { status, output } = update(branch, "behind");
    expect(status).toBe(1);
    expect(output).not.toContain("::warning::");
    expect(output).toContain("CI for behind");
  },
);

it("leaves CI for the next run when the merge didn't start", () => {
  const { status, output } = update("behind-no-merge");
  expect(status).toBe(1);
  expect(output).not.toContain("CI for");
});

it("starts CI that an earlier run failed to start", () => {
  expect(update("untested").output).toContain("CI for untested");
});

// Needs jq, which GitHub's runners have.
it.skipIf(spawnSync("jq", ["--version"]).error)(
  "doesn't count a skipped run as CI",
  () => {
    expect(update("skipped").output).toContain("CI for skipped");
  },
);

it("does nothing without open pull requests", () => {
  expect(update()).toEqual({ status: 0, output: "" });
});
