import { describe, expect, it } from "vitest";
import { groupByDay } from "./agenda";

// Tests run in Asia/Taipei (UTC+8).
const now = new Date("2026-03-10T02:00:00Z");
const at = (startTime: string) => ({ startTime: new Date(startTime) });

describe("groupByDay", () => {
  it("groups by the local day and labels the near ones", () => {
    const groups = groupByDay(
      [
        at("2026-03-10T09:00:00Z"),
        // 01:00 on the 11th in Taipei, still the 10th in UTC.
        at("2026-03-10T17:00:00Z"),
        at("2026-03-12T09:00:00Z"),
      ],
      now,
    );
    expect(groups.map((g) => [g.label, g.sessions.length])).toEqual([
      ["Today", 1],
      ["Tomorrow", 1],
      ["Thursday, Mar 12", 1],
    ]);
  });

  it("leaves out the seventh day, which is only partly loaded", () => {
    const groups = groupByDay(
      [at("2026-03-16T09:00:00Z"), at("2026-03-17T01:00:00Z")],
      now,
    );
    expect(groups.map((g) => g.day)).toEqual(["2026-03-10", "2026-03-16"]);
  });

  it("drops earlier days and keeps an empty today", () => {
    expect(groupByDay([at("2026-03-09T09:00:00Z")], now)).toEqual([
      { day: "2026-03-10", label: "Today", sessions: [] },
    ]);
  });
});
