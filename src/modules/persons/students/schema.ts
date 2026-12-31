import { z } from "zod";
import { dateField } from "@/lib/validation";
import {
  CreatePersonSchema,
  UpdatePersonSchema,
  validators,
} from "@/modules/persons/schema";

// ========================================
// INPUT VALIDATION (DTOs)
// ========================================
const departsInOrder = (data: {
  admissionDate?: Date;
  departureDate?: Date | null;
}) =>
  !data.admissionDate ||
  !data.departureDate ||
  data.departureDate >= data.admissionDate;

const departureDateIssue = {
  path: ["departureDate"],
  message: "Departure date must be on or after admission date",
};

export const CreateStudentSchema = CreatePersonSchema.extend({
  email: validators.optionalEmail,
  currentSchool: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  gradeId: validators.uuid,
  textbookPublisher: z.string().trim().optional(),
  admissionDate: dateField,
  departureDate: validators.optionalDate,
}).refine(departsInOrder, departureDateIssue);

export const UpdateStudentSchema = UpdatePersonSchema.extend({
  email: validators.optionalEmail,
  currentSchool: z.string().trim().optional(),
  gradeId: validators.uuid.optional(),
  textbookPublisher: z.string().trim().optional(),
  admissionDate: dateField.optional(),
  departureDate: validators.optionalDate,
})
  .partial()
  // Sent together, so overlapping updates can't combine into a wrong order.
  .refine(
    (data) =>
      (data.admissionDate === undefined) === (data.departureDate === undefined),
    {
      path: ["departureDate"],
      message: "Admission and departure dates must be sent together",
    },
  )
  .refine(departsInOrder, departureDateIssue);

export type CreateStudentDTO = z.infer<typeof CreateStudentSchema>;
export type UpdateStudentDTO = z.infer<typeof UpdateStudentSchema>;
