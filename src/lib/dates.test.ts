import dayjs from "dayjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  dateToTimeOfDay,
  formatDate,
  fromPickerDate,
  schoolDay,
  startOfSchoolDay,
  startOfUtcDay,
  timeOfDayToDate,
  toPickerDate,
} from "./dates";

// vitest.config.mts runs tests in Asia/Taipei (UTC+8).
const storedBirthday = new Date("2016-05-10T00:00:00.000Z");

describe("date-only values", () => {
  it("runs in a positive UTC offset", () => {
    expect(new Date(2020, 0, 1).getTimezoneOffset()).toBe(-480);
  });

  it("formats stored dates as the same calendar day", () => {
    expect(formatDate(storedBirthday)).toBe("2016-05-10");
    expect(formatDate("2016-05-10T00:00:00.000Z", "MMM DD")).toBe("May 10");
    expect(formatDate(null)).toBe("");
  });

  it("round-trips through a date picker without shifting a day", () => {
    const pickerValue = toPickerDate(storedBirthday);
    expect(pickerValue?.date()).toBe(10);
    expect(fromPickerDate(pickerValue)).toBe("2016-05-10");
  });

  it("sends the calendar day the user picked", () => {
    // A picker returns local midnight; converting via UTC would give 2024-03-14.
    expect(fromPickerDate(dayjs("2024-03-15"))).toBe("2024-03-15");
    expect(fromPickerDate(null)).toBeNull();
    expect(toPickerDate(undefined)).toBeNull();
  });
});

describe("time-of-day values", () => {
  it("round-trips HH:mm:ss through Prisma's TIME representation", () => {
    const stored = timeOfDayToDate("18:30:00");
    expect(stored.toISOString()).toBe("1970-01-01T18:30:00.000Z");
    expect(dateToTimeOfDay(stored)).toBe("18:30:00");
  });
});

describe("startOfUtcDay", () => {
  it("truncates to midnight UTC", () => {
    expect(
      startOfUtcDay(new Date("2026-09-28T23:59:00.000Z")).toISOString(),
    ).toBe("2026-09-28T00:00:00.000Z");
  });
});

describe("the school's days", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("changes day at midnight in Taipei", () => {
    const day = (moment: string) => schoolDay(new Date(moment)).toISOString();
    expect(day("2026-10-02T15:59:59.999Z")).toBe("2026-10-02T00:00:00.000Z");
    expect(day("2026-10-02T16:00:00.000Z")).toBe("2026-10-03T00:00:00.000Z");
    expect(startOfSchoolDay(new Date("2026-10-03")).toISOString()).toBe(
      "2026-10-02T16:00:00.000Z",
    );
  });

  it("starts a day with two midnights at the first", async () => {
    // Which midnight Day.js picks depends on the current season.
    vi.useFakeTimers({ now: new Date("2027-01-01T12:00:00.000Z") });
    vi.stubEnv("SCHOOL_TIMEZONE", "America/Havana");
    vi.resetModules();
    const dates = await import("./dates");
    expect(dates.startOfSchoolDay(new Date("2026-11-01")).toISOString()).toBe(
      "2026-11-01T04:00:00.000Z",
    );
  });

  it("uses SCHOOL_TIMEZONE when set, across daylight saving changes", async () => {
    vi.stubEnv("SCHOOL_TIMEZONE", "America/New_York");
    vi.resetModules();
    const dates = await import("./dates");
    const start = (day: string) =>
      dates.startOfSchoolDay(new Date(day)).toISOString();
    // Clocks go forward on 2026-03-08 and back on 2026-11-01.
    expect(start("2026-03-08")).toBe("2026-03-08T05:00:00.000Z");
    expect(start("2026-03-09")).toBe("2026-03-09T04:00:00.000Z");
    expect(start("2026-11-01")).toBe("2026-11-01T04:00:00.000Z");
    expect(start("2026-11-02")).toBe("2026-11-02T05:00:00.000Z");
    expect(dates.schoolDay(new Date("2026-03-08T04:59:00.000Z"))).toEqual(
      new Date("2026-03-07"),
    );
  });
});
