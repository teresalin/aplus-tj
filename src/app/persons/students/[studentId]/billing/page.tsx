import type { Metadata } from "next";
import PaymentsIcon from "@mui/icons-material/PaymentsOutlined";
import Stack from "@mui/material/Stack";
import { notFound } from "next/navigation";

import EmptyState from "@/components/EmptyState";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { PersonHeader } from "@/modules/persons/components/PersonDetails";
import { studentStatus } from "@/modules/persons/students";
import { studentService } from "@/modules/persons/students/student.service";

export const metadata: Metadata = { title: "Student billing" };

export default async function StudentBillingPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requirePageAccess();
  const { studentId } = await params;
  if (!isUuid(studentId)) notFound();

  const student = await studentService.getById(studentId);
  if (!student) notFound();

  return (
    <Stack spacing={2}>
      <PersonHeader
        person={student.person}
        status={studentStatus(student)}
        subtitle={student.person.preferredName}
      />
      {/* TODO: show the student's billing records once billing is implemented. */}
      <EmptyState
        icon={<PaymentsIcon />}
        title="Billing isn't available yet"
        description="This student's records will show here once billing is ready."
      />
    </Stack>
  );
}
