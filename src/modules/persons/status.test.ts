import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { selectableTeachers, staffStatus } from "./staffs";
import { openEnrollmentWhere, studentStatus } from "./students";

describe("student status", () => {
  it("follows from open enrollments", () => {
    expect(studentStatus({ _count: { classStudents: 2 } })).toBe("Enrolled");
    expect(studentStatus({ _count: { classStudents: 0 } })).toBe(
      "Not enrolled",
    );
  });

  it("counts classes that still run, up to and including the last day", () => {
    const today = new Date("2027-01-15T00:00:00Z");
    expect(openEnrollmentWhere(today)).toEqual({
      class: { active: true },
      OR: [{ endDate: null }, { endDate: { gte: today } }],
    });
  });
});

describe("staff status", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2027-01-15T10:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const day = (date: string) => new Date(`${date}T00:00:00Z`);

  it("is Left only after the leave date", () => {
    expect(staffStatus({ leaveDate: null })).toBe("Employed");
    expect(staffStatus({ leaveDate: day("2027-01-15") })).toBe("Employed");
    expect(staffStatus({ leaveDate: day("2027-01-14") })).toBe("Left");
  });

  it("changes at midnight at the school", () => {
    const leaveDate = day("2027-01-15");
    vi.setSystemTime(new Date("2027-01-15T15:59:00Z"));
    expect(staffStatus({ leaveDate })).toBe("Employed");
    vi.setSystemTime(new Date("2027-01-15T16:00:00Z")); // January 16th in Taipei
    expect(staffStatus({ leaveDate })).toBe("Left");
  });

  it("offers staff who left only where they are already chosen", () => {
    const teachers = [
      { id: "a", name: "An", leaveDate: null },
      { id: "b", name: "Bo", leaveDate: day("2026-12-31") },
      { id: "c", name: "Cy", leaveDate: day("2026-12-31") },
    ];
    const ids = (selected: string) =>
      selectableTeachers(teachers, selected).map((t) => t.id);
    expect(ids("")).toEqual(["a"]);
    expect(ids("b")).toEqual(["a", "b"]);
  });
});
