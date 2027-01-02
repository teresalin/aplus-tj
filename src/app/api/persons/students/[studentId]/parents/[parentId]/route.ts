import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/authz";
import { handleApiError } from "@/lib/api/error-handler";
import { parseBody, parseId } from "@/lib/api/request";
import { UpdateParentLinkSchema } from "@/modules/persons/student-parents";
import { studentParentService } from "@/modules/persons/student-parents/student-parent.service";

type Params = { params: Promise<{ studentId: string; parentId: string }> };

/**
 * PATCH /api/persons/students/:studentId/parents/:parentId
 * Changes the relationship or the billing contact (admin only). Marking a
 * billing contact takes the mark off the student's other parents.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const { studentId, parentId } = await params;
    const link = await studentParentService.update(
      parseId(studentId),
      parseId(parentId),
      await parseBody(req, UpdateParentLinkSchema),
    );
    return NextResponse.json(link);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/persons/students/:studentId/parents/:parentId
 * Removes the link between a student and a parent (admin only).
 */
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const { studentId, parentId } = await params;
    await studentParentService.unlink(parseId(studentId), parseId(parentId));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
