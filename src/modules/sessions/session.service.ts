import "server-only";
import prisma from "@/lib/prisma";
import { HttpError, NotFoundError } from "@/lib/errors/custom-errors";
import { rethrowUniqueViolation } from "@/lib/errors/prisma-errors";
import {
  DEFAULT_SESSION_RANGE,
  sessionStartTimeFilter,
  type SessionRange,
} from "./constants";
import { sessionTimeChange } from "./time-change";
import { lockSession } from "./lock";
import { isEnrolledAt, splitRosterByAttendance } from "./roster";
import { sessionInclude, timeChangeSelect, type SessionDetail } from "./types";
import type { CreateSessionDTO, UpdateSessionDTO } from "./schema";

const DUPLICATE_SESSION = "This class already has a session at that time.";

export class SessionService {
  async getAll(range: SessionRange = DEFAULT_SESSION_RANGE) {
    return await prisma.session.findMany({
      where: {
        class: { active: true },
        startTime: sessionStartTimeFilter(range),
      },
      include: sessionInclude,
      orderBy: { startTime: "desc" },
    });
  }

  /** Sessions starting from `from` up to `to`, soonest first. */
  async getBetween(from: Date, to: Date) {
    return await prisma.session.findMany({
      where: { class: { active: true }, startTime: { gte: from, lt: to } },
      include: sessionInclude,
      orderBy: { startTime: "asc" },
    });
  }

  /**
   * The session plus its class roster, split into present and absent
   * students, and its time changes. Nobody is absent from a cancelled session.
   */
  async getDetail(id: string): Promise<SessionDetail | null> {
    const studentSelect = {
      select: { id: true, person: { select: { name: true } } },
    } as const;

    const session = await prisma.session.findFirst({
      where: { id, class: { active: true } },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            classStudents: {
              select: {
                startDate: true,
                endDate: true,
                student: studentSelect,
              },
              orderBy: { student: { person: { name: "asc" } } },
            },
          },
        },
        teacher: {
          select: { id: true, person: { select: { name: true, email: true } } },
        },
        attendances: { select: { student: studentSelect } },
        timeChanges: {
          select: timeChangeSelect,
          orderBy: { changedAt: "desc" },
        },
      },
    });
    if (!session) return null;

    const { present, absent, enrolled } = splitRosterByAttendance(
      session.startTime,
      session.class.classStudents,
      session.attendances.map((attendance) => attendance.student),
    );

    return {
      id: session.id,
      startTime: session.startTime,
      endTime: session.endTime,
      status: session.status,
      cancellationReason: session.cancellationReason,
      class: { id: session.class.id, name: session.class.name },
      teacher: { id: session.teacher.id, ...session.teacher.person },
      started: session.startTime <= new Date(),
      present,
      absent: session.status === "Cancelled" ? [] : absent,
      enrolled,
      timeChanges: session.timeChanges,
    };
  }

  /** Schedules a session, taught by the class's teacher unless another teacher is given. */
  async create(data: CreateSessionDTO) {
    let teacherId = data.teacherId;
    if (!teacherId) {
      const cls = await prisma.class.findUnique({
        where: { id: data.classId },
        select: { teacherId: true },
      });
      if (!cls) throw new NotFoundError("Class not found");
      teacherId = cls.teacherId;
    }

    try {
      return await prisma.session.create({
        data: {
          classId: data.classId,
          teacherId,
          startTime: data.startTime,
          endTime: data.endTime,
        },
        include: sessionInclude,
      });
    } catch (error) {
      rethrowUniqueViolation(error, DUPLICATE_SESSION);
    }
  }

  /**
   * Replaces the session's teacher, times, and status. A change of time is
   * recorded in the session's history, by `changedBy`, in the same transaction.
   * Recorded attendance must stay valid: the session can't move to the future
   * or to a day when a student who attended wasn't enrolled.
   */
  async update(id: string, data: UpdateSessionDTO, changedBy: string | null) {
    try {
      return await prisma.$transaction(async (tx) => {
        await lockSession(tx, id);
        const current = await tx.session.findUnique({
          where: { id },
          select: {
            startTime: true,
            endTime: true,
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
        if (!current) throw new NotFoundError("Session not found");

        // Attendance that was already invalid doesn't block the change.
        const isValidAt = (studentId: string, start: Date) =>
          start <= new Date() &&
          current.class.classStudents.some(
            (e) => e.studentId === studentId && isEnrolledAt(e, start),
          );
        if (
          current.attendances.some(
            ({ studentId }) =>
              isValidAt(studentId, current.startTime) &&
              !isValidAt(studentId, data.startTime),
          )
        ) {
          throw new HttpError(
            409,
            "This session has recorded attendance, so it can't move to the future or to a day when a student who attended wasn't enrolled. Correct the attendance first.",
          );
        }

        const timeChange = sessionTimeChange(current, data);
        return await tx.session.update({
          where: { id },
          data: {
            teacherId: data.teacherId,
            startTime: data.startTime,
            endTime: data.endTime,
            status: data.status,
            cancellationReason:
              data.status === "Cancelled"
                ? (data.cancellationReason ?? null)
                : null,
            ...(timeChange && {
              timeChanges: {
                create: { ...timeChange, reason: data.changeReason, changedBy },
              },
            }),
          },
          include: sessionInclude,
        });
      });
    } catch (error) {
      rethrowUniqueViolation(error, DUPLICATE_SESSION);
    }
  }

  /**
   * Permanently deletes a session created by mistake, together with its time
   * changes. A session with attendance is kept: cancel it instead.
   */
  async delete(id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await lockSession(tx, id);
      if ((await tx.attendance.count({ where: { sessionId: id } })) > 0) {
        throw new HttpError(
          409,
          "This session has attendance records, so it can't be deleted. Cancel it instead.",
        );
      }
      await tx.sessionTimeChange.deleteMany({ where: { sessionId: id } });
      await tx.session.delete({ where: { id } });
    });
  }
}

export const sessionService = new SessionService();
