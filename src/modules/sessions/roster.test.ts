import { describe, expect, it } from "vitest";

import { splitRosterByAttendance } from "./roster";

const student = (id: string) => ({ id, person: { name: `Student ${id}` } });
const enrolled = (id: string, startDate: string, endDate?: string) => ({
  startDate: new Date(startDate),
  endDate: endDate ? new Date(endDate) : null,
  student: student(id),
});

const sessionStart = new Date("2026-09-28T10:00:00.000Z");

describe("splitRosterByAttendance", () => {
  it("marks attendees present and other enrolled students absent", () => {
    const { present, absent } = splitRosterByAttendance(
      sessionStart,
      [enrolled("alice", "2025-01-01"), enrolled("bob", "2025-01-01")],
      [student("alice")],
    );
    expect(present).toEqual([{ id: "alice", name: "Student alice" }]);
    expect(absent).toEqual([{ id: "bob", name: "Student bob" }]);
  });

  it("ignores students who were not enrolled on the session date", () => {
    const { absent } = splitRosterByAttendance(
      sessionStart,
      [
        enrolled("left", "2025-01-01", "2026-06-01"),
        enrolled("joins-later", "2026-10-01"),
      ],
      [],
    );
    expect(absent).toEqual([]);
  });

  it("treats the enrollment end date as inclusive", () => {
    const { absent } = splitRosterByAttendance(
      sessionStart,
      [enrolled("last-day", "2025-01-01", "2026-09-28")],
      [],
    );
    expect(absent.map((s) => s.id)).toEqual(["last-day"]);
  });

  it("uses the school's date for a session before 08:00 in Taipei", () => {
    const { absent } = splitRosterByAttendance(
      new Date("2026-10-02T23:30:00.000Z"), // Saturday 07:30 in Taipei
      [
        enrolled("from-saturday", "2026-10-03"),
        enrolled("until-friday", "2026-01-01", "2026-10-02"),
        // Older rows can start at a time of day.
        enrolled("older-row", "2026-10-03T08:00:00Z"),
      ],
      [],
    );
    expect(absent.map((s) => s.id)).toEqual(["from-saturday", "older-row"]);
  });

  it("lists everyone enrolled on the date once, present or not", () => {
    const { absent, enrolled: roster } = splitRosterByAttendance(
      sessionStart,
      [
        enrolled("alice", "2025-01-01"),
        enrolled("bob", "2025-01-01"),
        enrolled("bob", "2026-01-01"),
        enrolled("joins-later", "2026-10-01"),
      ],
      [student("alice"), student("no-longer-enrolled")],
    );
    expect(roster.map((s) => s.id)).toEqual(["alice", "bob"]);
    expect(absent.map((s) => s.id)).toEqual(["bob"]);
  });
});
