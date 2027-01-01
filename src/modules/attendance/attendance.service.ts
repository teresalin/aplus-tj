import "server-only";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import type { Session } from "next-auth";
import { HttpError, NotFoundError } from "@/lib/errors/custom-errors";
import prisma from "@/lib/prisma";
import { activeEnrollmentWhere } from "@/modules/classes";
import { isEnrolledAt } from "@/modules/sessions/roster";
import { canRecordAttendance } from "./permissions";
import { buildAttendanceRows } from "./rows";
import type { RecordAttendanceDTO } from "./schema";
import type { WeeklyAttendance } from "./types";
import { weekDates } from "./week";

dayjs.extend(utc);

export class AttendanceService {
  /**
   * Attendance for every student enrolled in the class during the week that
   * starts on `weekStart`, across that week's sessions. Cancelled sessions
   * are left out, so nobody shows as absent from them.
   */
  async getWeek(
    classId: string,
    weekStart: Date,
  ): Promise<WeeklyAttendance | null> {
    const weekEnd = dayjs.utc(weekStart).add(7, "day").toDate();

    const cls = await prisma.class.findFirst({
      where: { id: classId, active: true },
      select: {
        id: true,
        name: true,
        classStudents: {
          where: {
            startDate: { lt: weekEnd },
            ...activeEnrollmentWhere(weekStart),
          },
          select: {
            startDate: true,
            endDate: true,
            student: {
              select: { id: true, person: { select: { name: true } } },
            },
          },
          orderBy: { student: { person: { name: "asc" } } },
        },
        sessions: {
          where: {
            startTime: { gte: weekStart, lt: weekEnd },
            status: "Scheduled",
          },
          select: {
            startTime: true,
            attendances: { select: { studentId: true } },
          },
          orderBy: { startTime: "asc" },
        },
      },
    });
    if (!cls) return null;

    return {
      class: { id: cls.id, name: cls.name },
      dates: weekDates(weekStart),
      rows: buildAttendanceRows(cls.classStudents, cls.sessions),
    };
  }

  /**
   * Marks the listed students present (a record) or not (no record) for a
   * session that has started. Everyone else's attendance stays as it is.
   */
  async record(
    sessionId: string,
    { students }: RecordAttendanceDTO,
    user: Session["user"],
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Locks the session, so its time and status can't change meanwhile, and
      // its class, which enrollment changes lock too.
      await tx.$queryRaw`
        SELECT s.id FROM session s JOIN class c ON c.id = s.class_id
        WHERE s.id = ${sessionId}::uuid FOR UPDATE`;
      const session = await tx.session.findFirst({
        where: { id: sessionId, class: { active: true } },
        select: {
          startTime: true,
          status: true,
          teacher: { select: { person: { select: { email: true } } } },
          attendances: { select: { studentId: true } },
          class: {
            select: {
              classStudents: {
                select: { studentId: true, startDate: true, endDate: true },
              },
            },
          },
        },
      });
      if (!session) throw new NotFoundError("Session not found");
      if (!canRecordAttendance(user, session.teacher.person.email)) {
        throw new HttpError(
          403,
          "You can only record attendance for sessions you teach.",
        );
      }
      if (session.status === "Cancelled") {
        throw new HttpError(
          409,
          "This session was cancelled, so its attendance can't be changed.",
        );
      }
      if (session.startTime > new Date()) {
        throw new HttpError(
          409,
          "Attendance can be recorded once the session starts.",
        );
      }

      const enrolled = new Set(
        session.class.classStudents
          .filter((e) => isEnrolledAt(e, session.startTime))
          .map((e) => e.studentId),
      );
      if (students.some((s) => !enrolled.has(s.studentId))) {
        throw new HttpError(
          409,
          "A student isn't enrolled in this class on the session's date. Reload the page and try again.",
        );
      }

      const recorded = new Set(session.attendances.map((a) => a.studentId));
      const added = students.filter(
        (s) => s.present && !recorded.has(s.studentId),
      );
      const removed = students.filter((s) => !s.present);
      await tx.attendance.createMany({
        data: added.map(({ studentId }) => ({ sessionId, studentId })),
      });
      await tx.attendance.deleteMany({
        where: {
          sessionId,
          studentId: { in: removed.map((s) => s.studentId) },
        },
      });
    });
  }
}

export const attendanceService = new AttendanceService();
