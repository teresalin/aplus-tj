import { z } from "zod";
import {
  CreatePersonSchema,
  UpdatePersonSchema,
} from "@/modules/persons/schema";

// ========================================
// PARENT DTOs (Input Validation)
// ========================================
// The school contacts parents by phone.
const phone = z.string().trim().min(1, "A phone number is required");

export const CreateParentSchema = CreatePersonSchema.extend({
  phone,
  // TODO: Add parent-specific fields if needed (e.g. relationship to student)
});
export const UpdateParentSchema = UpdatePersonSchema.extend({
  phone: phone.optional(),
});

export type CreateParentDTO = z.infer<typeof CreateParentSchema>;
export type UpdateParentDTO = z.infer<typeof UpdateParentSchema>;
