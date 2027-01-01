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
  *base=current*) ;;
  *base=conflict*) echo "gh: Merge conflict (HTTP 409)" >&2; exit 1 ;;
  *base=broken*) echo "gh: Server Error (HTTP 502)" >&2; exit 1 ;;
  "workflow run ci.yml --ref "*) echo "CI for $5" ;;
  *) echo "unexpected: $*" >&2; exit 1 ;;
esac
`;

function update(...branches) {
  const dir = mkdtempSync(join(tmpdir(), "update-prs-"));
  try {
    writeFileSync(join(dir, "gh"), GH, { mode: 0o755 });
    writeFileSync(join(dir, "branches"), branches.join("\n"));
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

it("starts CI only for a branch that got new code", () => {
  const { status, output } = update("current", "behind");
  expect(status).toBe(0);
  expect(output).toContain("CI for behind");
  expect(output).not.toContain("CI for current");
});

it("warns about a conflict without failing, and goes on", () => {
  const { status, output } = update("conflict", "behind");
  expect(status).toBe(0);
  expect(output).toContain("::warning::conflict conflicts with main");
  expect(output).toContain("CI for behind");
});

it("fails when a request fails, after trying the others", () => {
  const { status, output } = update("broken", "behind");
  expect(status).toBe(1);
  expect(output).toContain("CI for behind");
});

it("does nothing without open pull requests", () => {
  expect(update()).toEqual({ status: 0, output: "" });
});
