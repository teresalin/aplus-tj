import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/authz";
import { handleApiError } from "@/lib/api/error-handler";
import { parseBody, parseId } from "@/lib/api/request";
import { CreateEnrollmentSchema } from "@/modules/persons/students";
import { enrollmentService } from "@/modules/persons/students/enrollment.service";

type Params = { params: Promise<{ studentId: string }> };

/**
 * POST /api/persons/students/:studentId/enrollments
 * Enrolls a student in a class (admin only). Returns 409 when the class is
 * full or the student is already in it during those dates.
 */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const studentId = parseId((await params).studentId);
    const data = await parseBody(req, CreateEnrollmentSchema);
    const enrollment = await enrollmentService.create(studentId, data);
    return NextResponse.json(enrollment, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
