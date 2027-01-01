import { formatDate, schoolDay } from "@/lib/dates";
import { isEnrolledAt } from "@/modules/sessions/roster";
import type { AttendanceRow } from "./types";

interface Enrollment {
  startDate: Date;
  endDate: Date | null;
  student: { id: string; person: { name: string } };
}

interface WeekSession {
  startTime: Date;
  attendances: { studentId: string }[];
}

/**
 * One grid row per enrolled student, marking each of the week's sessions
 * (keyed by the school's date) as Present or Absent, or as Not taken until it
 * starts. Sessions the student missed while not enrolled are left out. A student
 * enrolled more than once appears once.
 */
export function buildAttendanceRows(
  enrollments: Enrollment[],
  sessions: WeekSession[],
  now: Date = new Date(),
): AttendanceRow[] {
  const rows = new Map<string, AttendanceRow>();

  for (const { student } of enrollments) {
    if (rows.has(student.id)) continue;

    const periods = enrollments.filter((e) => e.student.id === student.id);

    const attendance: AttendanceRow["attendance"] = {};
    for (const session of sessions) {
      const attended = session.attendances.some(
        (record) => record.studentId === student.id,
      );
      if (
        !attended &&
        !periods.some((period) => isEnrolledAt(period, session.startTime))
      ) {
        continue;
      }
      attendance[formatDate(schoolDay(session.startTime))] = attended
        ? "Present"
        : session.startTime > now
          ? "Not taken"
          : "Absent";
    }

    rows.set(student.id, {
      id: student.id,
      name: student.person.name,
      attendance,
    });
  }

  return Array.from(rows.values());
}
