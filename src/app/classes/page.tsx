import type { Metadata } from "next";
import GroupIcon from "@mui/icons-material/GroupOutlined";
import PersonIcon from "@mui/icons-material/PersonOutlined";
import SchoolIcon from "@mui/icons-material/SchoolOutlined";
import TodayIcon from "@mui/icons-material/TodayOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import IconLabel from "@/components/IconLabel";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/layout/PageHeader";
import LinkCard, { CardGrid } from "@/components/LinkCard";
import { requirePageAccess } from "@/lib/authz";
import { classService } from "@/modules/classes/class.service";
import { formatClassSize } from "@/modules/classes/format";
import { CreateClassButton } from "@/modules/classes/components";
import { gradeService } from "@/modules/grades/grade.service";
import { staffService } from "@/modules/persons/staffs/staff.service";
import { formatScheduleDays } from "@/modules/schedules";

export const metadata: Metadata = { title: "Classes" };

export default async function ClassesPage() {
  await requirePageAccess();
  const [classes, grades, teachers] = await Promise.all([
    classService.getAll(),
    gradeService.getAll(),
    staffService.getOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Classes"
        description="Who teaches what, when, and how full each class is."
        actions={<CreateClassButton grades={grades} teachers={teachers} />}
      />
      {classes.length === 0 ? (
        <EmptyState
          icon={<SchoolIcon />}
          title="No classes yet"
          description="Add your first class to start scheduling sessions and enrolling students."
        />
      ) : (
        <CardGrid>
          {classes.map((row) => (
            <LinkCard key={row.id} href={`/classes/${row.id}`} title={row.name}>
              <Typography variant="body2" color="text.secondary">
                {row.grade.name}
              </Typography>
              <Stack spacing={0.5} sx={{ mt: 1.5 }}>
                <IconLabel icon={PersonIcon} label="Teacher">
                  {row.teacher.person.name || "No teacher"}
                </IconLabel>
                <IconLabel icon={TodayIcon} label="Schedule">
                  {row.schedules.length
                    ? formatScheduleDays(row.schedules)
                    : "No schedule"}
                </IconLabel>
                <IconLabel icon={GroupIcon} label="Students">
                  {formatClassSize(row._count.classStudents, row.capacity)}{" "}
                  students
                </IconLabel>
              </Stack>
            </LinkCard>
          ))}
        </CardGrid>
      )}
    </>
  );
}
