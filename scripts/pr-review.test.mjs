import { expect, it } from "vitest";
import { findingsFor } from "./pr-review.mjs";

const comment = (overrides) => ({
  id: 1,
  original_commit_id: "new",
  user: { login: "coderabbitai[bot]", type: "Bot" },
  author_association: "NONE",
  path: "src/a.ts",
  line: 3,
  body: "Bug.<!-- hidden -->",
  ...overrides,
});
const person = { login: "someone", type: "User" };

it("returns findings on the newest commit from bots and trusted people only", () => {
  const findings = findingsFor("new", [
    comment(),
    comment({ id: 2, original_commit_id: "old" }),
    comment({ id: 3, in_reply_to_id: 1 }),
    comment({ id: 4, user: person }),
    comment({ id: 5, user: person, author_association: "OWNER", line: null }),
  ]);
  expect(findings.map((f) => f.id)).toEqual([1, 5]);
  expect(findings[0]).toMatchObject({ where: "src/a.ts:3", text: "Bug." });
});
