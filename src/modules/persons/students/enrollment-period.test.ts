import { describe, expect, it } from "vitest";

import {
  peakEnrollment,
  periodCovers,
  periodsOverlap,
} from "./enrollment-period";

const period = (startDate: string, endDate?: string) => ({
  startDate: new Date(startDate),
  endDate: endDate ? new Date(endDate) : null,
});

describe("periodsOverlap", () => {
  it.each([
    ["shares its last day", period("2026-01-01", "2026-02-01"), true],
    ["ends the day before", period("2026-01-01", "2026-01-31"), false],
    ["starts later, both open", period("2026-06-01"), true],
  ])("%s", (_name, other, expected) => {
    const from = period("2026-02-01");
    expect(periodsOverlap(from, other)).toBe(expected);
    expect(periodsOverlap(other, from)).toBe(expected);
  });
});

describe("periodCovers", () => {
  it.each([
    [period("2026-01-01"), period("2026-02-01"), true],
    [period("2026-01-01"), period("2026-02-01", "2026-03-01"), true],
    [period("2026-01-01", "2026-03-01"), period("2026-02-01"), false],
    [period("2026-02-01"), period("2026-01-01"), false],
    [
      period("2026-01-01", "2026-03-01"),
      period("2026-02-01", "2026-03-01"),
      true,
    ],
    [
      period("2026-01-01", "2026-03-01"),
      period("2026-02-01", "2026-03-02"),
      false,
    ],
  ])("%#", (outer, inner, expected) => {
    expect(periodCovers(outer, inner)).toBe(expected);
  });
});

describe("peakEnrollment", () => {
  const enrolled = (
    studentId: string,
    ...dates: Parameters<typeof period>
  ) => ({
    studentId,
    ...period(...dates),
  });

  it("counts one place for a student who replaces another", () => {
    const swap = [
      enrolled("bob", "2026-01-01", "2026-01-31"),
      enrolled("carol", "2026-02-01"),
    ];
    expect(peakEnrollment(swap, period("2026-01-15"))).toBe(1);
  });

  it("counts students who start later in the period", () => {
    const others = [
      enrolled("bob", "2026-01-01"),
      enrolled("carol", "2026-03-01"),
    ];
    expect(peakEnrollment(others, period("2026-02-01"))).toBe(2);
    expect(peakEnrollment(others, period("2026-02-01", "2026-02-28"))).toBe(1);
  });

  it("counts a student with overlapping enrollments once", () => {
    const twice = [
      enrolled("bob", "2026-01-01"),
      enrolled("bob", "2026-02-01"),
    ];
    expect(peakEnrollment(twice, period("2026-02-01"))).toBe(1);
  });

  it("is zero in an empty class", () => {
    expect(peakEnrollment([], period("2026-02-01"))).toBe(0);
  });
});
