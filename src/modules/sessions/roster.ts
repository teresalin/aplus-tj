import { startOfUtcDay } from "@/lib/dates";
import type { SessionStudent } from "./types";

interface RosterStudent {
  id: string;
  person: { name: string };
}

export interface EnrollmentPeriod {
  startDate: Date;
  endDate: Date | null;
}

interface Enrollment extends EnrollmentPeriod {
  student: RosterStudent;
}

const toSessionStudent = (student: RosterStudent): SessionStudent => ({
  id: student.id,
  name: student.person.name,
});

/** Whether an enrollment covers a session's date. End dates are inclusive. */
export function isEnrolledAt(
  { startDate, endDate }: EnrollmentPeriod,
  sessionStart: Date,
): boolean {
  return (
    startDate <= sessionStart &&
    (!endDate || endDate >= startOfUtcDay(sessionStart))
  );
}

/**
 * Splits a class roster for one session: students with an attendance record
 * are present; students enrolled on the session's date without one are absent.
 */
export function splitRosterByAttendance(
  sessionStart: Date,
  enrollments: Enrollment[],
  attendees: RosterStudent[],
): { present: SessionStudent[]; absent: SessionStudent[] } {
  const present = attendees.map(toSessionStudent);
  const presentIds = new Set(present.map((student) => student.id));

  const absent = enrollments
    .filter(
      (enrollment) =>
        isEnrolledAt(enrollment, sessionStart) &&
        !presentIds.has(enrollment.student.id),
    )
    .map((enrollment) => toSessionStudent(enrollment.student));

  return { present, absent };
}
