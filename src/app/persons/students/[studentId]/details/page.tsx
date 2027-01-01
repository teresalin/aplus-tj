import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import Section, { DetailList } from "@/components/Section";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { formatDate } from "@/lib/dates";
import { gradeService } from "@/modules/grades/grade.service";
import { PersonHeader } from "@/modules/persons/components/PersonDetails";
import { EditStudentButton } from "@/modules/persons/students/components";
import { studentStatus } from "@/modules/persons/students";
import { studentService } from "@/modules/persons/students/student.service";

export const metadata: Metadata = { title: "Student" };

export default async function StudentDetailsPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requirePageAccess();
  const { studentId } = await params;
  if (!isUuid(studentId)) notFound();

  const [student, grades] = await Promise.all([
    studentService.getById(studentId),
    gradeService.getAll(),
  ]);
  if (!student) notFound();

  return (
    <Stack spacing={2}>
      <PersonHeader
        person={student.person}
        status={studentStatus(student)}
        subtitle={student.person.preferredName}
        action={<EditStudentButton student={student} grades={grades} />}
      />
      <Section title="School">
        <DetailList
          items={[
            { label: "Current school", value: student.currentSchool },
            { label: "Grade", value: student.grade.name },
            { label: "Textbook publisher", value: student.textbookPublisher },
          ]}
        />
      </Section>
      <Section title="Enrollment">
        <DetailList
          items={[
            { label: "Admitted", value: formatDate(student.admissionDate) },
            { label: "Departed", value: formatDate(student.departureDate) },
          ]}
        />
      </Section>
      <Section title="Notes">
        <Typography sx={{ whiteSpace: "pre-line" }}>
          {student.person.notes || "No notes."}
        </Typography>
      </Section>
    </Stack>
  );
}
