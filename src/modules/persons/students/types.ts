import type { Prisma } from "@prisma/client";
import { activeEnrollmentWhere } from "@/modules/classes/types";

// ========================================
// PRISMA INCLUDE CONFIGS
// ========================================
export const studentIncludes = {
  /** Full student with person and grade */
  full: {
    person: true,
    grade: { select: { id: true, name: true } },
  },

  /** Fields shown in the students list */
  summary: {
    person: {
      select: {
        id: true,
        name: true,
        gender: true,
        phone: true,
        email: true,
        dateOfBirth: true,
        createdAt: true,
      },
    },
  },
} as const satisfies Record<string, Prisma.StudentInclude>;

/**
 * The enrollments that make a student enrolled: in a class that still runs, and
 * not ended as of `today`. Ones that start later count, as in class sizes.
 */
export const openEnrollmentWhere = (today: Date) =>
  ({
    class: { active: true },
    ...activeEnrollmentWhere(today),
  }) satisfies Prisma.ClassStudentWhereInput;

/** Counts a student's open enrollments, for `studentStatus`. */
export const openEnrollmentCount = (today: Date) =>
  ({
    select: { classStudents: { where: openEnrollmentWhere(today) } },
  }) satisfies Prisma.StudentCountOutputTypeDefaultArgs;

export const enrollmentInclude = {
  class: { select: { id: true, name: true } },
} as const satisfies Prisma.ClassStudentInclude;

// ========================================
// DOMAIN TYPES (Generated from Prisma)
// ========================================
export type Student = Prisma.StudentGetPayload<{
  include: typeof studentIncludes.full;
}>;

export type StudentSummary = Prisma.StudentGetPayload<{
  include: typeof studentIncludes.summary & {
    _count: ReturnType<typeof openEnrollmentCount>;
  };
}>;

/** A student's status follows from their classes, so nobody has to maintain it. */
export const studentStatus = (student: Pick<StudentSummary, "_count">) =>
  student._count.classStudents > 0 ? "Enrolled" : "Not enrolled";

/** A student's enrollment in a class, past or current. */
export type StudentEnrollment = Prisma.ClassStudentGetPayload<{
  include: typeof enrollmentInclude;
}>;
