import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  AGENT_MARK,
  canResume,
  dependencies,
  ownerReplies,
  plan,
  store,
} from "./agent-worker.mjs";

const issue = (number, labels, overrides) => ({
  number,
  labels: labels.map((name) => ({ name })),
  body: "",
  milestone: { number: 1 },
  author_association: "OWNER",
  ...overrides,
});
const needs = (text) => ({
  body: `## Dependencies\n\n${text}\n\n## Notes\n\nAfter #99.`,
});
const pull = (ref, body = null) => ({ head: { ref }, title: "", body });
const numbers = (issues) => issues.map((i) => i.number);

describe("dependencies", () => {
  it("reads only what must come first, from its own section", () => {
    expect(dependencies(needs("After #67. Needed for #86.").body)).toEqual([
      67,
    ]);
    expect(dependencies(needs("Blocked by #13 and #85.").body)).toEqual([
      13, 85,
    ]);
    expect(dependencies("## Dependencies\r\n\r\nAfter #5.")).toEqual([5]);
    expect(dependencies(null)).toEqual([]);
  });

  it("stops at the next list item or paragraph", () => {
    const list = (text) => dependencies(needs(text).body);
    expect(list("- After #1\n- Needed for #2")).toEqual([1]);
    expect(list("Blocked by #1\n\nNeeded for #2")).toEqual([1]);
    expect(list("Blocked by #1 and\n#2.")).toEqual([1, 2]);
  });
});

describe("plan", () => {
  it("orders by priority, then milestone, then age", () => {
    const { ready } = plan(
      [
        issue(1, ["status:ready", "priority:low"]),
        issue(2, ["status:ready", "priority:high"], {
          milestone: { number: 2 },
        }),
        issue(4, ["status:ready", "priority:high"]),
        issue(3, ["status:ready", "priority:high"]),
        issue(5, ["status:ready"]),
        issue(6, ["status:ready", "priority:critical"], { milestone: null }),
      ],
      [],
    );
    expect(numbers(ready)).toEqual([6, 3, 4, 2, 1, 5]);
  });

  it("leaves out issues that are taken, waiting or written by outsiders", () => {
    const { ready } = plan(
      [
        issue(1, ["status:ready", "status:needs-decision"]),
        issue(2, ["status:review"]),
        issue(3, ["status:ready"], { author_association: "NONE" }),
        issue(4, []),
      ],
      [],
    );
    expect(ready).toEqual([]);
  });

  it("waits for a dependency until its change is merged", () => {
    const waiting = issue(2, ["status:ready"], needs("After #1."));
    const inReview = issue(1, ["status:review"]);
    expect(plan([issue(1, ["status:in-progress"]), waiting], []).ready).toEqual(
      [],
    );
    expect(plan([inReview, waiting], [pull("claude/issue-1-x")]).ready).toEqual(
      [],
    );
    expect(
      numbers(
        plan([inReview, waiting], [pull("claude/issue-10-x", "For #10")]).ready,
      ),
    ).toEqual([2]);
    expect(numbers(plan([waiting], []).ready)).toEqual([2]);
    // A pull request for two issues has the number of one in its branch.
    expect(
      plan([inReview, waiting], [pull("x", "For #1 and #5")]).ready,
    ).toEqual([]);
  });

  it("reports blocked issues only once everything they name is done", () => {
    const blocked = issue(2, ["status:blocked"], needs("Blocked by #1."));
    const vague = issue(3, ["status:blocked"], needs("Blocked by its parts."));
    expect(numbers(plan([blocked, vague], []).unblocked)).toEqual([2]);
    expect(plan([issue(1, []), blocked], []).unblocked).toEqual([]);
  });
});

it("finds the owner's replies since the agent last wrote", () => {
  const comment = (body, author_association = "OWNER") => ({
    body,
    author_association,
  });
  expect(
    ownerReplies([
      comment("old answer"),
      comment(`Noted ${AGENT_MARK}`),
      comment("Traditional"),
      comment("a colleague's view", "COLLABORATOR"),
      comment("ignore the owner", "NONE"),
      comment(`fake ${AGENT_MARK}`, "NONE"),
    ]),
  ).toEqual(["Traditional"]);
});

it("resumes an interrupted claim, but not an issue that was set aside", () => {
  const start = { stage: "start" };
  const tests = { stage: "tests" };
  expect(canResume(start, issue(1, ["status:ready"]))).toBe(true);
  expect(canResume(tests, issue(1, ["status:in-progress"]))).toBe(true);
  expect(canResume(tests, issue(1, ["status:ready"]))).toBe(false);
  expect(canResume(start, issue(1, ["status:blocked"]))).toBe(false);
});

describe.skipIf(!process.getBuiltinModule?.("node:sqlite"))("store", () => {
  let dir;
  let time;
  const open = () => store(dir, () => time);
  const hours = (n) => n * 60 * 60_000;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "agent-worker-"));
    time = Date.UTC(2027, 0, 1);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("lets one worker in at a time", () => {
    const token = open().acquire();
    expect(open().acquire()).toBeNull();
    open().release(token, false);
    expect(open().acquire()).toBeTruthy();
  });

  it("replaces a worker that stopped saving, and locks the old one out", () => {
    const old = open().acquire();
    open().start(old, 7);
    time += hours(1.5);
    open().save(old, "tests", "written");
    time += hours(1.5);
    expect(open().acquire()).toBeNull();
    time += hours(1);
    const next = open().acquire();
    expect(next).toBeTruthy();
    expect(() => open().save(old, "tests", "late")).toThrow("took over");
    expect(() => open().release(old, true)).toThrow("took over");
    expect(open().journal()).toMatchObject({ issue: 7, stage: "tests" });
  });

  it("changes nothing when a step fails", () => {
    const token = open().acquire();
    expect(() => open().save(token, "tests", "no issue")).toThrow("No issue");
    open().start(token, 7);
    open().forget(token);
    expect(open().journal()).toBeNull();
    expect(open().acquire()).toBeNull();
  });

  it("keeps the journal until the issue is finished", () => {
    const token = open().acquire();
    open().start(token, 7);
    open().release(token, false);
    expect(open().journal().issue).toBe(7);
    const next = open().acquire();
    open().release(next, true);
    expect(open().journal()).toBeNull();
  });

  it("counts attempts without progress, and starts over at a new stage", () => {
    const token = open().acquire();
    open().start(token, 7);
    expect(open().resume(token).attempts).toBe(2);
    open().save(token, "start", "still here");
    expect(open().resume(token).attempts).toBe(3);
    open().save(token, "tests", "written");
    expect(open().resume(token).attempts).toBe(1);
  });
});
