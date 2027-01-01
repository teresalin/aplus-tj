import { schoolDay, startOfUtcDay } from "@/lib/dates";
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
  const day = schoolDay(sessionStart);
  // Older rows can start at a time of day.
  return startOfUtcDay(startDate) <= day && (!endDate || endDate >= day);
}

/**
 * Splits a class roster for one session: students with an attendance record
 * are present; students enrolled on the session's date without one are absent.
 * `enrolled` lists everyone enrolled on that date once, whichever they are.
 */
export function splitRosterByAttendance(
  sessionStart: Date,
  enrollments: Enrollment[],
  attendees: RosterStudent[],
): {
  present: SessionStudent[];
  absent: SessionStudent[];
  enrolled: SessionStudent[];
} {
  const present = attendees.map(toSessionStudent);
  const presentIds = new Set(present.map((student) => student.id));

  const enrolled = Array.from(
    new Map(
      enrollments
        .filter((enrollment) => isEnrolledAt(enrollment, sessionStart))
        .map(({ student }) => [student.id, toSessionStudent(student)]),
    ).values(),
  );
  const absent = enrolled.filter((student) => !presentIds.has(student.id));

  return { present, absent, enrolled };
}
