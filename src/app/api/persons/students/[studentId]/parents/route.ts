import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/authz";
import { handleApiError } from "@/lib/api/error-handler";
import { parseBody, parseId } from "@/lib/api/request";
import { LinkParentSchema } from "@/modules/persons/student-parents";
import { studentParentService } from "@/modules/persons/student-parents/student-parent.service";

type Params = { params: Promise<{ studentId: string }> };

/**
 * POST /api/persons/students/:studentId/parents
 * Links an existing or a new parent to a student (admin only). Returns 409
 * when they are already linked.
 */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const studentId = parseId((await params).studentId);
    const data = await parseBody(req, LinkParentSchema);
    const link = await studentParentService.link(studentId, data);
    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
