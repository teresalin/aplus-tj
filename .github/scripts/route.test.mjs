import { describe, expect, it } from "vitest";
import { route } from "./route.mjs";

const CLAUDE = "Co-Authored-By: Claude Opus <noreply@anthropic.com>";
const CODEX = "Co-authored-by: Codex <noreply@openai.com>";

const pr = (overrides = {}) => ({
  labels: [],
  head: { ref: "feature" },
  body: null,
  user: { login: "someone" },
  ...overrides,
});
const commit = (message, login = "someone") => ({
  author: { login },
  commit: { message },
});
const label = (name) => ({ labels: [{ name }] });

describe("route", () => {
  it("never picks an agent that wrote the PR", () => {
    expect(route(pr(), [commit(`x\n\n${CLAUDE}`)], []).reviewer).toBe("codex");
    expect(route(pr(), [commit(`x\n\n${CODEX}`)], []).reviewer).toBe("claude");
    expect(
      route(pr({ head: { ref: "codex/fix" } }), [commit("x")], []).reviewer,
    ).toBe("claude");
    expect(
      route(pr(), [commit("x", "chatgpt-codex-connector[bot]")], []).reviewer,
    ).toBe("claude");
    expect(
      route(
        pr({ body: "🤖 Generated with [Claude Code](https://claude.com)" }),
        [commit("x")],
        [],
      ).reviewer,
    ).toBe("codex");
  });

  it("refuses when both agents wrote it, or the author is unknown", () => {
    expect(() =>
      route(pr(), [commit(`x\n\n${CLAUDE}`), commit(`y\n\n${CODEX}`)], []),
    ).toThrow(/both/);
    expect(() =>
      route(pr(label("by-human")), [commit(`${CLAUDE}\n${CODEX}`)], []),
    ).toThrow(/both/);
    expect(() => route(pr(), [commit("mentions Codex")], [])).toThrow(/label/);
  });

  it("keeps the same reviewer after a fix to a human PR", () => {
    const human = pr(label("by-human"));
    const before = route(human, [commit("x")], []);
    const after = route(
      human,
      [commit("x"), commit(`agent-fix: round 1\n\n${CLAUDE}`)],
      [],
    );
    expect(before).toMatchObject({
      reviewer: "codex",
      fixer: "claude",
      rounds: 0,
    });
    expect(after).toMatchObject({
      reviewer: "codex",
      fixer: "claude",
      rounds: 1,
    });
  });

  it("leaves changes to .github for a person to merge", () => {
    const run = (file) => route(pr(label("by-claude")), [], [file]).can_merge;
    expect(run({ filename: "src/a.ts" })).toBe(true);
    expect(run({ filename: ".github/workflows/ci.yml" })).toBe(false);
    expect(
      run({ filename: "old.yml", previous_filename: ".github/old.yml" }),
    ).toBe(false);
  });
});
