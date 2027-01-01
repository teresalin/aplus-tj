import type { Session } from "next-auth";

/**
 * Admins record attendance for any session; teachers only for the sessions
 * they teach, matched by the email on their staff record.
 */
export function canRecordAttendance(
  user: Pick<Session["user"], "role" | "email">,
  teacherEmail: string | null,
): boolean {
  if (user.role === "admin") return true;
  return (
    user.role === "teacher" &&
    !!user.email &&
    user.email.toLowerCase() === teacherEmail?.toLowerCase()
  );
}
