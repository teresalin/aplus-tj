import type { Metadata } from "next";
import dayjs from "dayjs";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Link from "next/link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import PageHeader from "@/components/layout/PageHeader";
import Section from "@/components/Section";
import { requirePageAccess } from "@/lib/authz";
import { assignmentService } from "@/modules/assignments/assignment.service";
import AssignmentList from "@/modules/assignments/components/AssignmentList";
import { classService } from "@/modules/classes/class.service";
import SessionAgenda from "@/modules/dashboard/components/SessionAgenda";
import { studentService } from "@/modules/persons/students/student.service";
import { sessionService } from "@/modules/sessions/session.service";

export const metadata: Metadata = { title: "Dashboard" };

const seeAll = (href: string) => (
  <Button component={Link} href={href} size="small">
    See all
  </Button>
);

export default async function DashboardPage() {
  const { user } = await requirePageAccess();
  const now = dayjs();
  const [sessions, assignments, classes, studentCount] = await Promise.all([
    // A day earlier than now, since "today" depends on the viewer's timezone.
    sessionService.getBetween(
      now.subtract(1, "day").toDate(),
      now.add(7, "day").toDate(),
    ),
    assignmentService.getAll("upcoming"),
    classService.getAll(),
    studentService.countActive(),
  ]);

  const totals = [
    {
      label: "Active students",
      value: studentCount,
      href: "/persons/students",
    },
    { label: "Classes", value: classes.length, href: "/classes" },
    {
      label: "Upcoming assignments",
      value: assignments.length,
      href: "/assignments?filter=upcoming",
    },
  ];

  return (
    <>
      <PageHeader
        title={user.name ? `Welcome back, ${user.name}` : "Welcome back"}
        description="Here is what's coming up at A Plus."
      />
      <Box
        sx={{
          display: "grid",
          gap: 2,
          alignItems: "start",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1.5fr) minmax(0, 1fr)",
          },
        }}
      >
        <Section title="Sessions" action={seeAll("/schedules")}>
          <SessionAgenda
            sessions={sessions.map((session) => ({
              id: session.id,
              className: session.class.name,
              teacherName: session.teacher.person.name,
              startTime: session.startTime,
              endTime: session.endTime,
              status: session.status,
            }))}
          />
        </Section>
        <Stack spacing={2}>
          <Box
            sx={{
              display: "grid",
              gap: 1,
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              p: { xs: 2, sm: 3 },
              borderRadius: 1.4,
              bgcolor: "primary.main",
              color: "primary.contrastText",
            }}
          >
            {totals.map(({ label, value, href }) => (
              <Link key={label} href={href}>
                <Typography
                  component="span"
                  sx={{
                    display: "block",
                    fontSize: 32,
                    fontWeight: 800,
                    lineHeight: 1.1,
                  }}
                >
                  {value}
                </Typography>
                <Typography component="span" variant="body2">
                  {label}
                </Typography>
              </Link>
            ))}
          </Box>
          <Section
            title="Assignments due"
            action={seeAll("/assignments?filter=upcoming")}
          >
            <AssignmentList assignments={assignments.slice(0, 4)} />
          </Section>
          <Section title="Class sizes" action={seeAll("/classes")}>
            {classes.length === 0 ? (
              <Typography color="text.secondary">No classes yet.</Typography>
            ) : (
              <Stack spacing={2}>
                {classes.slice(0, 5).map((cls) => {
                  const enrolled = cls._count.classStudents;
                  return (
                    <Box key={cls.id}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        gap={2}
                        sx={{ mb: 0.75 }}
                      >
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ fontWeight: 600 }}
                        >
                          {cls.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          noWrap
                        >
                          {enrolled} of {cls.capacity}
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        aria-label={`${cls.name}: ${enrolled} of ${cls.capacity} places taken`}
                        value={
                          cls.capacity
                            ? Math.min(100, (enrolled / cls.capacity) * 100)
                            : 0
                        }
                        sx={{ height: 8, borderRadius: 0.4 }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Section>
        </Stack>
      </Box>
    </>
  );
}
