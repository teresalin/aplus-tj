import type { Metadata } from "next";

import PageHeader from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/authz";
import ScheduleCalendar from "@/modules/schedules/components/ScheduleCalendar";
import { sessionService } from "@/modules/sessions/session.service";

export const metadata: Metadata = { title: "Schedule" };

export default async function SchedulesPage() {
  await requirePageAccess();
  // shortcut: loads every session, load by visible month once there are thousands.
  const sessions = await sessionService.getAll("all");

  return (
    <>
      <PageHeader
        title="Schedule"
        description="Every session on the calendar. Choose one to open it."
      />
      <ScheduleCalendar
        sessions={sessions.map((session) => ({
          id: session.id,
          title: session.class.name,
          start: session.startTime,
          end: session.endTime,
          cancelled: session.status === "Cancelled",
        }))}
      />
    </>
  );
}
