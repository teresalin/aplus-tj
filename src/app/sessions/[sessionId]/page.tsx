import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import PageHeader from "@/components/layout/PageHeader";
import Section, { DetailList } from "@/components/Section";
import StatusChip from "@/components/StatusChip";
import LocalDateTime from "@/components/LocalDateTime";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { canRecordAttendance } from "@/modules/attendance";
import RecordAttendanceButton from "@/modules/attendance/components/RecordAttendanceButton";
import StudentChips from "@/modules/sessions/components/StudentChips";
import { sessionService } from "@/modules/sessions/session.service";

export const metadata: Metadata = { title: "Session" };

export default async function SessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { user } = await requirePageAccess();
  const { sessionId } = await params;
  if (!isUuid(sessionId)) notFound();

  const details = await sessionService.getDetail(sessionId);
  if (!details) notFound();

  const scheduled = details.status === "Scheduled";
  const withoutRecord =
    scheduled && !details.started ? "Not yet taken" : "Absent";
  const canRecord =
    scheduled &&
    details.started &&
    details.enrolled.length > 0 &&
    canRecordAttendance(user, details.teacher.email);
  const presentIds = new Set(details.present.map((student) => student.id));

  return (
    <>
      <PageHeader
        title={details.class.name}
        description={
          <>
            <LocalDateTime
              value={details.startTime}
              format="dddd, MMMM D, YYYY"
            />
            {" · "}
            <LocalDateTime value={details.startTime} format="HH:mm" />–
            <LocalDateTime value={details.endTime} format="HH:mm" />
          </>
        }
        back={{ href: "/sessions", label: "Sessions" }}
        actions={<StatusChip status={details.status} />}
      />
      <Stack spacing={2}>
        {details.status === "Cancelled" && (
          <Alert severity="warning">
            This session was cancelled
            {details.cancellationReason
              ? `: ${details.cancellationReason}`
              : "."}
          </Alert>
        )}
        <Section
          title="Details"
          action={
            canRecord && (
              <RecordAttendanceButton
                sessionId={details.id}
                roster={details.enrolled.map((student) => ({
                  ...student,
                  present: presentIds.has(student.id),
                }))}
              />
            )
          }
        >
          <DetailList
            items={[
              { label: "Teacher", value: details.teacher.name },
              { label: "Attended", value: String(details.present.length) },
              { label: withoutRecord, value: String(details.absent.length) },
            ]}
          />
        </Section>
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { md: "1fr 1fr" },
          }}
        >
          <Section title="Attended">
            <StudentChips students={details.present} />
          </Section>
          <Section title={withoutRecord}>
            <StudentChips students={details.absent} variant="outlined" />
          </Section>
        </Box>
        {details.timeChanges.length > 0 && (
          <Section title="Time changes">
            <Stack spacing={1.5}>
              {details.timeChanges.map((change, index) => (
                <Box key={index}>
                  <Typography variant="body2">
                    Moved from{" "}
                    <LocalDateTime
                      value={change.previousStartTime}
                      format="YYYY-MM-DD HH:mm"
                    />
                    {"–"}
                    <LocalDateTime
                      value={change.previousEndTime}
                      format="HH:mm"
                    />{" "}
                    to{" "}
                    <LocalDateTime
                      value={change.newStartTime}
                      format="YYYY-MM-DD HH:mm"
                    />
                    {"–"}
                    <LocalDateTime value={change.newEndTime} format="HH:mm" />
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    <LocalDateTime
                      value={change.changedAt}
                      format="YYYY-MM-DD HH:mm"
                    />
                    {change.changedBy && ` by ${change.changedBy}`}
                    {change.reason && ` · ${change.reason}`}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Section>
        )}
      </Stack>
    </>
  );
}
