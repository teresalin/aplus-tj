import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import {
  approvalHolds,
  canReport,
  report,
  stopReasons,
  withoutOldAttempts,
} from "./pr-review.mjs";

const bot = { login: "coderabbitai[bot]", type: "Bot" };
const person = { login: "someone", type: "User" };
const comment = (overrides) => ({
  id: 1,
  original_commit_id: "new",
  user: bot,
  author_association: "NONE",
  path: "src/a.ts",
  line: 3,
  body: "Bug.<!-- hidden -->",
  html_url: "https://example.test",
  ...overrides,
});
const check = (name, conclusion, status = "completed") => ({
  name,
  conclusion,
  status,
  html_url: "url",
  output: { title: "Finished" },
});
const full = (commit_id) => ({
  user: { login: "sourcery-ai[bot]", type: "Bot" },
  state: "COMMENTED",
  commit_id,
  body: "### Sourcery assessment\n\n**Fine.**",
});
const reviewed = [
  check("CodeRabbit", "success"),
  check("Sourcery review", "success"),
];
const run = (overrides) =>
  report({
    sha: "new",
    comments: [],
    reviews: [],
    conversation: [],
    stops: [],
    messages: "",
    checks: [...reviewed, check("checks", "success")],
    pr: { mergeable: true, merged: false, base: { ref: "main" } },
    ...overrides,
  });

it("is clean only when reviewed, passing and mergeable", () => {
  expect(run()).toContain("CLEAN");
  for (const problem of [
    {
      checks: [
        check("CodeRabbit", "neutral"),
        check("Sourcery review", "skipped"),
        check("checks", "success"),
      ],
    },
    {
      checks: [
        reviewed[0],
        check("Sourcery review", "failure"),
        check("checks", "success"),
      ],
    },
    { checks: [...reviewed, check("checks", "failure")] },
    { pr: { mergeable: false, base: { ref: "main" } } },
    { pr: { mergeable: null, merged: false, base: { ref: "main" } } },
    {
      pr: {
        mergeable: true,
        mergeable_state: "behind",
        base: { ref: "main" },
      },
    },
    { checks: reviewed },
    { checks: [...reviewed, check("checks", null, "in_progress")] },
    { checks: [...reviewed, check("checks", "skipped")] },
    { comments: [comment()] },
  ]) {
    expect(run(problem)).not.toContain("CLEAN");
  }
});

it("says what to do when an unmerged pull request is behind", () => {
  const behind = (merged) =>
    run({
      pr: {
        merged,
        mergeable: true,
        mergeable_state: "behind",
        base: { ref: "main" },
      },
    });
  expect(behind(false)).toContain(
    "BEHIND main: merge it into this branch, run the checks and push.",
  );
  expect(behind(true)).toContain("MERGED");
  expect(behind(true)).not.toContain("BEHIND");
});

it("isn't clean when a passing check wasn't a full review", () => {
  const ci = check("checks", "success");
  const output = run({ checks: [reviewed[1], ci], reviews: [full("old")] });
  expect(output).toContain("NOT FULLY REVIEWED by Sourcery review");
  expect(output).not.toContain("CLEAN");
});

it("says when the only review isn't an approval", () => {
  const reason = "CodeRabbit finished without approving";
  const review = (state, commit_id = "new") => ({
    user: bot,
    state,
    commit_id,
    body: "",
  });
  expect(run({ reviews: [review("APPROVED")] })).not.toContain(reason);
  for (const reviews of [
    [],
    [review("DISMISSED")],
    [full("new")],
    [review("APPROVED", "old")],
  ]) {
    expect(run({ reviews })).toContain(reason);
  }

  const older = { reviews: [review("APPROVED", "old")], holds: true };
  expect(run(older)).not.toContain(reason);
});

// Starts dozens of git processes, which is slow on Windows.
it(
  "keeps an approval only if nothing but main was added",
  { timeout: 60_000 },
  () => {
    const cwd = mkdtempSync(join(tmpdir(), "approval-"));
    const git = (...args) =>
      execFileSync(
        "git",
        ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args],
        { cwd, encoding: "utf8", stdio: "pipe" },
      ).trim();
    const commit = (file, text = "text\n") => {
      writeFileSync(join(cwd, file), text);
      git("add", ".");
      git("commit", "-qm", file);
      return git("rev-parse", "HEAD");
    };
    const holds = () =>
      approvalHolds(approved, git("rev-parse", "HEAD"), "main", git);
    let approved;
    try {
      git("init", "-qb", "main");
      commit("start");
      git("checkout", "-qb", "feature");
      approved = commit("feature");
      git("checkout", "-q", "main");
      commit("other");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("checkout", "-q", "feature");
      expect(holds()).toBe(true);
      git("merge", "-q", "--no-edit", "main");
      expect(holds()).toBe(true);
      // The same merge with an edit added to it.
      writeFileSync(join(cwd, "feature"), "changed\n");
      git("commit", "-qa", "--amend", "--no-edit");
      expect(holds()).toBe(false);
      git("reset", "-q", "--hard", approved);
      commit("more");
      expect(holds()).toBe(false);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  },
);

it("isn't clean while the merge waits to start again", () => {
  const output = run({ stops: ["Not merging yet: main changed."] });
  expect(output).toContain("STILL WAITING: Not merging yet: main changed.");
  expect(output).not.toMatch(/CLEAN|PERSON TO MERGE: Not/);
});

it("asks for a review, not a person, when nobody reviewed all of it", () => {
  const output = run({
    checks: [
      reviewed[1],
      check("checks", "success"),
      check("merge", "failure"),
    ],
    stops: ["no reviewer has reviewed all of it, up to the latest commit."],
  });
  expect(output).toContain("NOT FULLY REVIEWED");
  expect(output).not.toMatch(/NEEDS A PERSON|FAILED CHECK/);
});

it("drops a failed fallback once a newer run replaced it", () => {
  const failed = { ...check("fallback", "failure"), id: 1 };
  const skipped = { ...check("fallback", "skipped"), id: 2 };
  expect(withoutOldAttempts([failed])).toEqual([failed]);
  expect(withoutOldAttempts([failed, skipped])).toEqual([skipped]);
});

it("uses only the newest attempt to merge", () => {
  const merge = (id, conclusion) => ({ ...check("merge", conclusion), id });
  const [failed, passed, skipped] = [
    merge(1, "failure"),
    merge(2, "success"),
    merge(3, "skipped"),
  ];
  expect(withoutOldAttempts([failed, reviewed[0], skipped, passed])).toEqual([
    reviewed[0],
    passed,
  ]);
});

it("reports once one reviewer and every check are done", () => {
  const ci = check("checks", "success");
  expect(canReport([reviewed[1], ci])).toBe(true);
  expect(canReport([ci])).toBe(false);
  expect(canReport([reviewed[1], check("checks", null, "queued")])).toBe(false);
});

it("accepts one review when the other reviewer is out of credit", () => {
  const ci = check("checks", "success");
  const rateLimited = {
    ...reviewed[0],
    output: { title: "Review rate limited" },
  };
  for (const checks of [
    [rateLimited, reviewed[1], ci],
    [reviewed[0], check("Sourcery review", "skipped"), ci],
    [check("CodeRabbit", "skipped"), reviewed[1], ci],
    [check("CodeRabbit", "timed_out"), reviewed[1], ci],
    [reviewed[1], ci],
  ]) {
    const output = run({ checks, reviews: [full("new")] });
    expect(output).toContain("COVERED BY THE OTHER REVIEWER");
    expect(output).not.toMatch(/NOT FULLY REVIEWED|FAILED CHECK/);
  }
});

it("reports findings from bots and people with access, not outsiders", () => {
  const output = run({
    comments: [
      comment(),
      comment({ id: 2, in_reply_to_id: 1 }),
      comment({ id: 3, user: person }),
      comment({ id: 4, user: person, author_association: "OWNER" }),
    ],
  });
  expect(output.match(/FINDING \d+/g)).toEqual(["FINDING 1", "FINDING 4"]);
  expect(output).not.toContain("hidden");
});

it("lists earlier findings until a commit says it fixed them", () => {
  const comments = [
    comment({ id: 12, original_commit_id: "old" }),
    comment({ id: 123, original_commit_id: "old" }),
  ];
  const output = run({ comments, messages: "x\n\nFixes-review-comment: 123" });
  expect(output.match(/not marked fixed: \d+/g)).toEqual([
    "not marked fixed: 12",
  ]);
});

it("reports findings that are only in a review's text", () => {
  const review = { commit_id: "new", user: bot, body: "Outside the diff" };
  const withState = (state) => run({ reviews: [{ ...review, state }] });
  expect(withState("COMMENTED")).toContain("Outside the diff");
  expect(withState("COMMENTED")).not.toContain("CLEAN");
  expect(withState("APPROVED")).toContain("CLEAN");
  expect(withState("APPROVED")).toContain("Outside the diff");
  expect(withState("DISMISSED")).toContain("CLEAN");
});

it("finds the reason for not merging on a green check", async () => {
  const merge = { ...check("merge", "success"), id: 5 };
  const annotations = {
    5: [{ message: "Not merging: a reason." }, { message: "Other" }],
  };
  const checks = [...reviewed, check("checks", "success"), merge];
  const stops = await stopReasons(checks, async (id) => annotations[id]);
  expect(stops).toEqual(["a reason."]);
  expect(run({ checks, stops })).toContain(
    "NEEDS A PERSON TO MERGE: a reason.",
  );
});

it("says when a person has to merge, without calling it a failure", () => {
  const checks = [
    ...reviewed,
    check("checks", "success"),
    check("merge", "failure"),
  ];
  expect(run({ checks })).toContain("FAILED CHECK merge");
  const stopped = run({ checks, stops: ["it has open review threads."] });
  expect(stopped).toContain("NEEDS A PERSON TO MERGE: it has open");
  expect(stopped).toContain("CLEAN");
  expect(stopped).not.toContain("FAILED");

  const outsider = { user: person, author_association: "NONE", body: "Do x" };
  const commented = run({ conversation: [outsider] });
  expect(commented).toContain("NEEDS A PERSON TO MERGE");
  expect(commented).not.toContain("Do x");
});

it("shows Sourcery's latest assessment when it asks for a person", () => {
  const assess = (verdict, commit_id) => ({
    user: { login: "sourcery-ai[bot]", type: "Bot" },
    state: "COMMENTED",
    commit_id,
    body: `Hey\n\n### Sourcery assessment\n\n**${verdict}** Why.\n\n***\n\nAds`,
  });
  const asks = assess("Needs a human reviewer.", "older");
  const shown = run({ reviews: [asks] });
  expect(shown).toContain("SOURCERY WANTS A PERSON (assessed older)");
  expect(shown).toContain("**Needs a human reviewer.** Why.");
  expect(shown).not.toContain("Ads");
  expect(run({ reviews: [asks, assess("Fine.", "older")] })).not.toContain(
    "WANTS A PERSON",
  );
});

it("names earlier findings that are still open", () => {
  const body = "**Minor** · **Quick win**\n\n**The real title.**\n\nDetails";
  const comments = [comment({ original_commit_id: "old", body })];
  expect(run({ comments })).toMatch(/not marked fixed: 1 .*\nThe real title\./);
});
