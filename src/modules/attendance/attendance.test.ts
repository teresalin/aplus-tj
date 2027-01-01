import { afterEach, describe, expect, it, vi } from "vitest";

import { buildAttendanceRows } from "./rows";
import { addWeeks, parseWeekParam, startOfWeek, weekDates } from "./week";

describe("week helpers", () => {
  afterEach(() => vi.useRealTimers());

  it("starts weeks on Sunday", () => {
    // 2026-09-26 is a Saturday; 2026-09-27 is a Sunday.
    expect(
      startOfWeek(new Date("2026-09-26T23:00:00.000Z")).toISOString(),
    ).toBe("2026-09-20T00:00:00.000Z");
    expect(
      startOfWeek(new Date("2026-09-27T05:00:00.000Z")).toISOString(),
    ).toBe("2026-09-27T00:00:00.000Z");
  });

  it("parses ?week= to the start of that week", () => {
    expect(parseWeekParam("2026-09-30").toISOString()).toBe(
      "2026-09-27T00:00:00.000Z",
    );
    expect(parseWeekParam(["2026-09-30", "2020-01-01"]).toISOString()).toBe(
      "2026-09-27T00:00:00.000Z",
    );
  });

  it("falls back to the current week for malformed input", () => {
    expect(parseWeekParam("not-a-date")).toEqual(startOfWeek(new Date()));
  });

  it("moves to the new week at midnight on Sunday at the school", () => {
    vi.useFakeTimers({ now: new Date("2026-09-26T15:59:00.000Z") });
    expect(parseWeekParam()).toEqual(new Date("2026-09-20"));
    vi.setSystemTime(new Date("2026-09-26T16:00:00.000Z"));
    expect(parseWeekParam()).toEqual(new Date("2026-09-27"));
  });

  it("lists the week's days and navigates between weeks", () => {
    const dates = weekDates(new Date("2026-09-27T00:00:00.000Z"));
    expect(dates).toHaveLength(7);
    expect([dates[0], dates[6]]).toEqual(["2026-09-27", "2026-10-03"]);
    expect(addWeeks("2026-09-27", -1)).toBe("2026-09-20");
  });
});

describe("buildAttendanceRows", () => {
  const enrolled = (
    id: string,
    name: string,
    startDate = "2026-01-01",
    endDate?: string,
  ) => ({
    startDate: new Date(startDate),
    endDate: endDate ? new Date(endDate) : null,
    student: { id, person: { name } },
  });
  const alice = enrolled("alice", "Chen Alice");
  const bob = enrolled("bob", "Lin Bob");
  const sessions = [
    {
      startTime: new Date("2026-09-28T10:00:00.000Z"),
      attendances: [{ studentId: "alice" }],
    },
    { startTime: new Date("2026-09-30T10:00:00.000Z"), attendances: [] },
  ];

  it("marks each student present or absent for each session day", () => {
    expect(buildAttendanceRows([alice, bob], sessions)).toEqual([
      {
        id: "alice",
        name: "Chen Alice",
        attendance: { "2026-09-28": "Present", "2026-09-30": "Absent" },
      },
      {
        id: "bob",
        name: "Lin Bob",
        attendance: { "2026-09-28": "Absent", "2026-09-30": "Absent" },
      },
    ]);
  });

  it("shows sessions that haven't started as not taken, unless recorded", () => {
    const attendance = (now: string) =>
      buildAttendanceRows([alice, bob], sessions, new Date(now)).map(
        (row) => row.attendance,
      );
    expect(attendance("2026-09-28T09:00:00.000Z")).toEqual([
      { "2026-09-28": "Present", "2026-09-30": "Not taken" },
      { "2026-09-28": "Not taken", "2026-09-30": "Not taken" },
    ]);
    expect(attendance("2026-09-30T10:00:00.000Z")[1]).toEqual({
      "2026-09-28": "Absent",
      "2026-09-30": "Absent",
    });
  });

  it("shows a session at 07:30 on Saturday in Taipei under Saturday", () => {
    const [row] = buildAttendanceRows(
      [enrolled("new", "Wu New", "2026-10-03")],
      [{ startTime: new Date("2026-10-02T23:30:00.000Z"), attendances: [] }],
      new Date("2026-10-03T02:00:00.000Z"),
    );
    expect(row.attendance).toEqual({ "2026-10-03": "Absent" });
  });

  it("leaves sessions outside a student's enrollment blank", () => {
    const [joined, left] = buildAttendanceRows(
      [
        enrolled("joined", "Wu Joined", "2026-09-29"),
        enrolled("left", "Wu Left", "2026-01-01", "2026-09-28"),
      ],
      sessions,
    );
    expect(joined.attendance).toEqual({ "2026-09-30": "Absent" });
    expect(left.attendance).toEqual({ "2026-09-28": "Absent" });
  });

  it("covers every enrollment of a student who left and came back", () => {
    const [row] = buildAttendanceRows(
      [
        enrolled("back", "Wu Back", "2026-01-01", "2026-09-28"),
        enrolled("back", "Wu Back", "2026-09-30"),
      ],
      sessions,
    );
    expect(row.attendance).toEqual({
      "2026-09-28": "Absent",
      "2026-09-30": "Absent",
    });
  });

  it("lists a student with several enrollments once", () => {
    expect(buildAttendanceRows([alice, alice], [])).toEqual([
      { id: "alice", name: "Chen Alice", attendance: {} },
    ]);
  });
});
