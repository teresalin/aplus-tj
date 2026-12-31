import type { EnrollmentPeriod } from "@/modules/sessions/roster";

/** Whether two periods share a day. First and last days are both inclusive. */
export function periodsOverlap(
  a: EnrollmentPeriod,
  b: EnrollmentPeriod,
): boolean {
  return (
    (!a.endDate || b.startDate <= a.endDate) &&
    (!b.endDate || a.startDate <= b.endDate)
  );
}

/** Whether every day of `inner` is also in `outer`. */
export function periodCovers(
  outer: EnrollmentPeriod,
  inner: EnrollmentPeriod,
): boolean {
  return (
    outer.startDate <= inner.startDate &&
    (!outer.endDate || (!!inner.endDate && inner.endDate <= outer.endDate))
  );
}

/**
 * The most students enrolled on any one day of `period`. Older data can hold
 * overlapping enrollments of one student, who still takes one place.
 */
export function peakEnrollment(
  enrollments: (EnrollmentPeriod & { studentId: string })[],
  period: EnrollmentPeriod,
): number {
  const during = enrollments.filter((e) => periodsOverlap(e, period));
  // The number only rises on a day somebody starts.
  const days = [
    period.startDate,
    ...during
      .map((e) => e.startDate)
      .filter((startDate) => startDate > period.startDate),
  ];
  return Math.max(
    ...days.map(
      (day) =>
        new Set(
          during
            .filter((e) => periodsOverlap(e, { startDate: day, endDate: day }))
            .map((e) => e.studentId),
        ).size,
    ),
  );
}
