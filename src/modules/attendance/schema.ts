import { z } from "zod";

/**
 * Marks students present or not for one session. Only the students listed
 * change, so a page opened earlier can't undo what someone else recorded.
 */
export const RecordAttendanceSchema = z.object({
  students: z
    .array(
      z.object({ studentId: z.uuid().toLowerCase(), present: z.boolean() }),
    )
    .min(1)
    .refine(
      (students) =>
        new Set(students.map((s) => s.studentId)).size === students.length,
      "Each student can be listed only once",
    ),
});

export type RecordAttendanceDTO = z.infer<typeof RecordAttendanceSchema>;
