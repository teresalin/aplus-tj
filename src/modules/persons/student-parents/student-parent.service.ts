import "server-only";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { NotFoundError } from "@/lib/errors/custom-errors";
import { rethrowUniqueViolation } from "@/lib/errors/prisma-errors";
import { toParentCreateInput } from "@/modules/persons/parents/parent.service";
import { personOptionSelect, type FamilyLink } from "./types";
import type { LinkParentDTO, UpdateParentLinkDTO } from "./schema";

const linkSelect = {
  id: true,
  relationship: true,
  billingContact: true,
} as const satisfies Prisma.StudentParentSelect;

const otherPerson = { select: { person: { select: personOptionSelect } } };

/**
 * Takes the billing contact mark off a student's parents. Locks the student
 * first, so simultaneous requests can't each mark a parent.
 */
async function clearBillingContact(
  tx: Prisma.TransactionClient,
  studentId: string,
) {
  const students = await tx.$queryRaw<unknown[]>`
    SELECT id FROM student WHERE id = ${studentId}::uuid FOR UPDATE`;
  if (students.length === 0) throw new NotFoundError("Student not found");
  await tx.studentParent.updateMany({
    where: { studentId, billingContact: true },
    data: { billingContact: false },
  });
}

export class StudentParentService {
  /** A student's parents, the billing contact first. */
  async getParents(studentId: string): Promise<FamilyLink[]> {
    const links = await prisma.studentParent.findMany({
      where: { studentId },
      select: { ...linkSelect, parent: otherPerson },
      orderBy: [
        { billingContact: "desc" },
        { parent: { person: { name: "asc" } } },
      ],
    });
    return links.map(({ parent, ...link }) => ({ ...link, ...parent }));
  }

  /** The students a parent is linked to. */
  async getStudents(parentId: string): Promise<FamilyLink[]> {
    const links = await prisma.studentParent.findMany({
      where: { parentId },
      select: { ...linkSelect, student: otherPerson },
      orderBy: { student: { person: { name: "asc" } } },
    });
    return links.map(({ student, ...link }) => ({ ...link, ...student }));
  }

  /**
   * Everyone who could be linked, for the dialog to search.
   * shortcut: sends the whole list to the browser, as the people lists do;
   * search on the server once a school has thousands.
   */
  async getOptions(kind: "parent" | "student") {
    return await prisma.person.findMany({
      where: { [kind]: { isNot: null } },
      select: personOptionSelect,
      orderBy: { name: "asc" },
    });
  }

  /** Links a parent to a student, creating the parent first if it is new. */
  async link(studentId: string, data: LinkParentDTO) {
    const { parentId, newParent, relationship, billingContact } = data;
    try {
      return await prisma.$transaction(async (tx) => {
        if (billingContact) await clearBillingContact(tx, studentId);
        return await tx.studentParent.create({
          data: {
            student: { connect: { id: studentId } },
            parent: newParent
              ? { create: toParentCreateInput(newParent) }
              : { connect: { id: parentId } },
            relationship,
            billingContact,
          },
        });
      });
    } catch (error) {
      // A new parent can't be linked yet, so there it is the parent's own
      // details that are taken; the route names them.
      if (newParent) throw error;
      rethrowUniqueViolation(
        error,
        "This parent is already linked to this student.",
      );
    }
  }

  /** Fields left out of `data` stay unchanged. */
  async update(studentId: string, parentId: string, data: UpdateParentLinkDTO) {
    return await prisma.$transaction(async (tx) => {
      if (data.billingContact) await clearBillingContact(tx, studentId);
      return await tx.studentParent.update({
        where: { studentId_parentId: { studentId, parentId } },
        data,
      });
    });
  }

  /** Removes only the link; the student and the parent stay. */
  async unlink(studentId: string, parentId: string): Promise<void> {
    await prisma.studentParent.delete({
      where: { studentId_parentId: { studentId, parentId } },
    });
  }
}

export const studentParentService = new StudentParentService();
