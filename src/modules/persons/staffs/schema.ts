import { z } from "zod";
import { dateField } from "@/lib/validation";
import {
  CreatePersonSchema,
  UpdatePersonSchema,
  validators,
} from "@/modules/persons/schema";

// ========================================
// STAFF DTOs (Input Validation)
// ========================================
const leavesInOrder = (data: { hireDate?: Date; leaveDate?: Date | null }) =>
  !data.hireDate || !data.leaveDate || data.leaveDate >= data.hireDate;

const leaveDateIssue = {
  path: ["leaveDate"],
  message: "Leave date must be on or after hire date",
};

export const CreateStaffSchema = CreatePersonSchema.extend({
  roleId: validators.uuid,
  hireDate: dateField,
  leaveDate: validators.optionalDate,
}).refine(leavesInOrder, leaveDateIssue);

export const UpdateStaffSchema = UpdatePersonSchema.extend({
  roleId: validators.uuid.optional(),
  hireDate: dateField.optional(),
  leaveDate: validators.optionalDate,
})
  .partial()
  // Sent together, so overlapping updates can't combine into a wrong order.
  .refine(
    (data) => (data.hireDate === undefined) === (data.leaveDate === undefined),
    {
      path: ["leaveDate"],
      message: "Hire and leave dates must be sent together",
    },
  )
  .refine(leavesInOrder, leaveDateIssue);

export type CreateStaffDTO = z.infer<typeof CreateStaffSchema>;
export type UpdateStaffDTO = z.infer<typeof UpdateStaffSchema>;
