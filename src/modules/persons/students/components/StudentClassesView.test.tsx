import dayjs from "dayjs";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import {
  hasValidDates,
  toEnrollmentDatesValues,
} from "./EnrollmentDatesDialog";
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
  });
});
