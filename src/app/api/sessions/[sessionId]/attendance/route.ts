import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/authz";
import { handleApiError } from "@/lib/api/error-handler";
import { parseBody, parseId } from "@/lib/api/request";
import { RecordAttendanceSchema } from "@/modules/attendance";
import { attendanceService } from "@/modules/attendance/attendance.service";

type Params = { params: Promise<{ sessionId: string }> };

/**
 * PATCH /api/sessions/:sessionId/attendance
 * Marks the listed students present or not. Admins may do so for any session;
 * the service refuses teachers who don't teach this one.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { session: auth } = await authorize();
    const sessionId = parseId((await params).sessionId);
    const data = await parseBody(req, RecordAttendanceSchema);
    await attendanceService.record(sessionId, data, auth.user);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
