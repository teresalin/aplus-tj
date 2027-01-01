import "server-only";
import type { Prisma } from "@prisma/client";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import prisma from "@/lib/prisma";
import {
  formatDate,
  schoolDay,
  startOfSchoolDay,
  startOfUtcDay,
} from "@/lib/dates";
import { HttpError, NotFoundError } from "@/lib/errors/custom-errors";
import type { EnrollmentPeriod } from "@/modules/sessions/roster";
import {
  peakEnrollment,
  periodCovers,
  periodsOverlap,
} from "./enrollment-period";
import { enrollmentInclude } from "./types";
import type { CreateEnrollmentDTO, UpdateEnrollmentDTO } from "./schema";

dayjs.extend(utc);

interface LockedClass {
  id: string;
  capacity: number | null;
  active: boolean;
}

/**
 * Locks the class until the transaction ends, so simultaneous requests can't
 * both take its last place or enroll the same student twice.
 */
async function lockClass(
  tx: Prisma.TransactionClient,
  classId: string,
): Promise<LockedClass> {
  const [cls] = await tx.$queryRaw<LockedClass[]>`
    SELECT id, capacity, active FROM class WHERE id = ${classId}::uuid FOR UPDATE`;
  if (!cls) throw new NotFoundError("Class not found");
  return cls;
}

/** Locks the enrollment's class, then reads the enrollment as it is now. */
async function lockEnrollment(
  tx: Prisma.TransactionClient,
  studentId: string,
  id: string,
) {
  const where = { id, studentId };
  const found = await tx.classStudent.findFirst({ where });
  const cls = found && (await lockClass(tx, found.classId));
  const enrollment = cls && (await tx.classStudent.findFirst({ where }));
  if (!enrollment) throw new NotFoundError("Enrollment not found");
  return { cls, enrollment };
}

/** Session start times on the days of a period, first and last included. */
function startsDuring({ startDate, endDate }: EnrollmentPeriod) {
  return {
    gte: startOfSchoolDay(startDate),
    ...(endDate && {
      lt: startOfSchoolDay(dayjs.utc(endDate).add(1, "day").toDate()),
    }),
  };
}

/** Older rows can start at a time of day, but periods are compared by day. */
function fromStartOfDay<P extends EnrollmentPeriod>(period: P): P {
  return { ...period, startDate: startOfUtcDay(period.startDate) };
}

/**
 * Refuses a period that repeats another enrollment of the student in the class
 * or exceeds the class's capacity. `current` is the enrollment being changed.
 */
async function assertAvailable(
  tx: Prisma.TransactionClient,
  cls: LockedClass,
  studentId: string,
  period: EnrollmentPeriod,
  current?: EnrollmentPeriod & { id: string },
) {
  const before = current && fromStartOfDay(current);
  const rows = await tx.classStudent.findMany({
    where: { classId: cls.id, ...(current && { id: { not: current.id } }) },
    select: { studentId: true, startDate: true, endDate: true },
  });

  const others = rows.map(fromStartOfDay);

  // Shortening one of two enrollments that already overlap must stay possible.
  const addsDays = !before || !periodCovers(before, period);
  if (
    addsDays &&
    others.some((e) => e.studentId === studentId && periodsOverlap(e, period))
  ) {
    throw new HttpError(
      409,
      "This student is already enrolled in this class during those dates.",
    );
  }

  // Past days can't be overfilled any more, so only places from today on count.
  const today = schoolDay();
  if (cls.capacity === null || (period.endDate && period.endDate < today)) {
    return;
  }
  const upcoming = {
    startDate: period.startDate > today ? period.startDate : today,
    endDate: period.endDate,
  };
  // An enrollment that takes no new days is fine even in an overfull class.
  if (before && periodCovers(before, upcoming)) return;
  if (peakEnrollment(others, upcoming) >= cls.capacity) {
    throw new HttpError(
      409,
      `This class is full during those dates (capacity ${cls.capacity}).`,
    );
  }
}

export class EnrollmentService {
  /** Enrolls a student in an active class, with no last day yet. */
  async create(studentId: string, { classId, startDate }: CreateEnrollmentDTO) {
    return await prisma.$transaction(async (tx) => {
      const student = await tx.student.findUnique({
        where: { id: studentId },
        select: { id: true },
      });
      if (!student) throw new NotFoundError("Student not found");
      const cls = await lockClass(tx, classId);
      if (!cls.active) throw new NotFoundError("Class not found");

      await assertAvailable(tx, cls, studentId, { startDate, endDate: null });
      return await tx.classStudent.create({
        data: { studentId, classId, startDate },
        include: enrollmentInclude,
      });
    });
  }

  /**
   * Replaces an enrollment's first and last day. Unenrolling sets the last day,
   * so the enrollment stays as history. Recorded attendance must stay covered;
   * absences follow from the dates, so correcting those may drop some.
   */
  async update(studentId: string, id: string, period: UpdateEnrollmentDTO) {
    return await prisma.$transaction(async (tx) => {
      const { cls, enrollment } = await lockEnrollment(tx, studentId, id);
      await assertAvailable(tx, cls, studentId, period, enrollment);

      const leftOut = await tx.session.findFirst({
        where: {
          classId: cls.id,
          attendances: { some: { studentId } },
          startTime: startsDuring(enrollment),
          NOT: { startTime: startsDuring(period) },
        },
        select: { startTime: true },
      });
      if (leftOut) {
        throw new HttpError(
          409,
          `This student attended the class on ${formatDate(schoolDay(leftOut.startTime))}, which those dates leave out.`,
        );
      }

      return await tx.classStudent.update({
        where: { id },
        data: { startDate: period.startDate, endDate: period.endDate },
        include: enrollmentInclude,
      });
    });
  }

  /**
   * Permanently deletes an enrollment made by mistake. Once the class has met
   * during it, the enrollment is part of the attendance history and is kept.
   */
  async delete(studentId: string, id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const { cls, enrollment } = await lockEnrollment(tx, studentId, id);

      const met = await tx.session.findFirst({
        where: {
          classId: cls.id,
          startTime: startsDuring(enrollment),
          OR: [
            { status: "Scheduled", startTime: { lte: new Date() } },
            { attendances: { some: { studentId } } },
          ],
        },
        select: { id: true },
      });
      if (met) {
        throw new HttpError(
          409,
          "The class has met during this enrollment, so it can't be deleted. If the student is leaving, set a last day. If they were never in this class, change the dates to leave out those sessions, then delete it.",
        );
      }

      await tx.classStudent.delete({ where: { id } });
    });
  }
}

export const enrollmentService = new EnrollmentService();
