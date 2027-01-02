import "server-only";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { parentIncludes } from "./types";
import type { CreateParentDTO, UpdateParentDTO } from "./schema";

/** A new parent, for creating one alone or together with a student link. */
export function toParentCreateInput(data: CreateParentDTO) {
  return {
    person: {
      create: {
        name: data.name,
        preferredName: data.preferredName,
        gender: data.gender,
        phone: data.phone,
        email: data.email,
        dateOfBirth: data.dateOfBirth,
        notes: data.notes,
        active: true,
      },
    },
  } satisfies Prisma.ParentCreateInput;
}

export class ParentService {
  async getById(id: string) {
    return await prisma.parent.findUnique({
      where: { id },
      include: parentIncludes.full,
    });
  }

  async getAll() {
    return await prisma.parent.findMany({
      include: parentIncludes.summary,
      orderBy: { person: { name: "asc" } },
    });
  }

  async create(data: CreateParentDTO) {
    return await prisma.parent.create({
      data: toParentCreateInput(data),
      include: parentIncludes.full,
    });
  }

  /** Fields left out of `data` stay unchanged. */
  async update(id: string, data: UpdateParentDTO) {
    return await prisma.parent.update({
      where: { id },
      data: { person: { update: data } },
      include: parentIncludes.full,
    });
  }
}

export const parentService = new ParentService();
