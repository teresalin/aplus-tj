import type { Metadata } from "next";
import { notFound } from "next/navigation";

import PageHeader from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { parseWeekParam } from "@/modules/attendance";
import { attendanceService } from "@/modules/attendance/attendance.service";
import WeeklyAttendanceGrid from "@/modules/attendance/components/WeeklyAttendanceGrid";

export const metadata: Metadata = { title: "Attendance" };

export default async function ClassAttendancePage({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  await requirePageAccess();
  const { classId } = await params;
  if (!isUuid(classId)) notFound();

  const attendance = await attendanceService.getWeek(
    classId,
    parseWeekParam((await searchParams).week),
  );
  if (!attendance) notFound();

  return (
    <>
      <PageHeader
        title={attendance.class.name}
        description="Weekly attendance"
        back={{ href: "/attendance", label: "Attendance" }}
      />
      <WeeklyAttendanceGrid
        classId={attendance.class.id}
        dates={attendance.dates}
        rows={attendance.rows}
      />
    </>
  );
}
