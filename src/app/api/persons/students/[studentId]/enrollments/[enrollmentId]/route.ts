import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/authz";
import { handleApiError } from "@/lib/api/error-handler";
import { parseBody, parseId } from "@/lib/api/request";
import { UpdateEnrollmentSchema } from "@/modules/persons/students";
import { enrollmentService } from "@/modules/persons/students/enrollment.service";

type Params = {
  params: Promise<{ studentId: string; enrollmentId: string }>;
};

/**
 * PUT /api/persons/students/:studentId/enrollments/:enrollmentId
 * Replaces an enrollment's first and last day (admin only). Setting the last
 * day unenrolls the student and keeps the enrollment as history.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const { studentId, enrollmentId } = await params;
    const enrollment = await enrollmentService.update(
      parseId(studentId),
      parseId(enrollmentId),
      await parseBody(req, UpdateEnrollmentSchema),
    );
    return NextResponse.json(enrollment);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/persons/students/:studentId/enrollments/:enrollmentId
 * Permanently deletes an enrollment made by mistake (admin only). Returns 409
 * once the class has met during it; set its last day instead.
 */
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const { studentId, enrollmentId } = await params;
    await enrollmentService.delete(parseId(studentId), parseId(enrollmentId));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
