import type { ParentRelationship } from "@prisma/client";
import { z } from "zod";
import { CreateParentSchema } from "@/modules/persons/parents/schema";
import { validators } from "@/modules/persons/schema";

export const parentRelationships = [
  "Mother",
  "Father",
  "Grandparent",
  "Guardian",
  "Other",
] as const satisfies readonly ParentRelationship[];

const relationship = z.enum(parentRelationships);

/** Links an existing parent by id, or creates `newParent` and links it. */
export const LinkParentSchema = z
  .object({
    parentId: validators.uuid.optional(),
    newParent: CreateParentSchema.optional(),
    relationship,
    billingContact: z.boolean(),
  })
  .refine((data) => !data.parentId !== !data.newParent, {
    path: ["parentId"],
    message: "Send either an existing parent or a new one",
  });

export const UpdateParentLinkSchema = z.object({
  relationship: relationship.optional(),
  billingContact: z.boolean().optional(),
});

export type LinkParentDTO = z.infer<typeof LinkParentSchema>;
export type UpdateParentLinkDTO = z.infer<typeof UpdateParentLinkSchema>;
