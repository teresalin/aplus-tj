import dayjs from "dayjs";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import {
  hasValidDates,
  lastDayHelp,
  toEnrollmentDatesValues,
} from "./EnrollmentDatesDialog";
import { closeIfCurrent } from "@/components/FormDialog";
import StudentClassesView from "./StudentClassesView";

const enrollment = (startDate: string, endDate: string | null = null) => ({
  id: "enrollment",
  classId: "math",
  studentId: "alice",
  startDate: new Date(startDate),
  endDate: endDate ? new Date(endDate) : null,
  createdAt: new Date(startDate),
  updatedAt: new Date(startDate),
  class: { id: "math", name: "Math" },
});
const view = (enrollments: ReturnType<typeof enrollment>[]) =>
  render(
    <StudentClassesView
      studentId="alice"
      enrollments={enrollments}
      classes={[]}
    />,
  );

describe("StudentClassesView", () => {
  it("offers Unenroll only while there is no last day", () => {
    expect(view([enrollment("2026-01-01")])).toContain("Unenroll");
    const ended = view([enrollment("2026-01-01", "2026-05-31")]);
    expect(ended).not.toContain("Unenroll");
    expect(ended).toContain("2026-05-31");
  });
});

describe("enrollment dates form", () => {
  it("suggests today as the last day, or a later first day", () => {
    const lastDay = (startDate: string) =>
      toEnrollmentDatesValues(enrollment(startDate), true).endDate?.format(
        "YYYY-MM-DD",
      );
    expect(lastDay("2026-01-01")).toBe(dayjs().format("YYYY-MM-DD"));
    expect(lastDay("2999-01-01")).toBe("2999-01-01");
  });

  it("requires a last day only to unenroll, on or after the first", () => {
    const startDate = dayjs("2026-02-01");
    const valid = (endDate: dayjs.Dayjs | null, unenrolling = false) =>
      hasValidDates({ startDate, endDate }, unenrolling);
    expect(valid(null)).toBe(true);
    expect(valid(null, true)).toBe(false);
    expect(valid(startDate, true)).toBe(true);
    expect(valid(dayjs("2026-01-31"))).toBe(false);
    expect(valid(dayjs("nonsense"))).toBe(false);
    expect(valid(dayjs("2926-03-01"))).toBe(false);
    expect(
      hasValidDates({ startDate: dayjs("1020-02-06"), endDate: null }, false),
    ).toBe(false);
  });

  it("explains a last day before the first", () => {
    const help = (endDate: dayjs.Dayjs | null) =>
      lastDayHelp({ startDate: dayjs("2026-02-01"), endDate }, false);
    expect(help(dayjs("2026-01-31"))).toContain("can't be before");
    expect(help(dayjs("2026-02-01"))).toContain("Leave blank");
    expect(help(null)).toContain("Leave blank");
  });
});

describe("closeIfCurrent", () => {
  it("closes the finished dialog, but not one opened after it", () => {
    const cancelled = { type: "delete" };
    // Reopening the same kind of dialog makes a new one.
    const reopened = { type: "delete" };
    expect(closeIfCurrent(cancelled, cancelled)).toBeNull();
    expect(closeIfCurrent(reopened, cancelled)).toBe(reopened);
    expect(closeIfCurrent(null, cancelled)).toBeNull();
  });
});
