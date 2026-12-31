import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import PageHeader from "@/components/layout/PageHeader";
import Section, { DetailList } from "@/components/Section";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { classService } from "@/modules/classes/class.service";
import { formatClassSize } from "@/modules/classes/format";
import {
  ClassStudentsGrid,
  EditClassButton,
} from "@/modules/classes/components";
import AssignmentList from "@/modules/assignments/components/AssignmentList";
import { gradeService } from "@/modules/grades/grade.service";
import { staffService } from "@/modules/persons/staffs/staff.service";

export const metadata: Metadata = { title: "Class" };

export default async function ClassPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  await requirePageAccess();
  const { classId } = await params;
  if (!isUuid(classId)) notFound();

  const [classDetail, grades, teachers] = await Promise.all([
    classService.getById(classId),
    gradeService.getAll(),
    staffService.getOptions(),
  ]);
  if (!classDetail) notFound();

  return (
    <>
      <PageHeader
        title={classDetail.name}
        description={classDetail.grade.name}
        back={{ href: "/classes", label: "Classes" }}
        actions={
          <EditClassButton
            existingClass={classDetail}
            grades={grades}
            teachers={teachers}
          />
        }
      />
      <Stack spacing={2}>
        <Section title="Details">
          <DetailList
            items={[
              { label: "Teacher", value: classDetail.teacher.person.name },
              {
                label: "Students",
                value: formatClassSize(
                  classDetail.classStudents.length,
                  classDetail.capacity,
                ),
              },
              ...classDetail.schedules.map((schedule) => ({
                label: schedule.dayOfWeek,
                value: `${schedule.startTime.slice(0, 5)} – ${schedule.endTime.slice(0, 5)}`,
              })),
            ]}
          />
        </Section>
        <Section title="Upcoming assignments">
          <AssignmentList
            assignments={classDetail.classAssignments.map(
              (ca) => ca.assignment,
            )}
          />
        </Section>
        <Section title="Students">
          {classDetail.classStudents.length ? (
            <ClassStudentsGrid enrollments={classDetail.classStudents} />
          ) : (
            <Typography color="text.secondary">
              No students are enrolled yet.
            </Typography>
          )}
        </Section>
      </Stack>
    </>
  );
}
