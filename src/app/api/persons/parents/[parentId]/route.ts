import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/authz";
import { handleApiError } from "@/lib/api/error-handler";
import { parseBody, parseId } from "@/lib/api/request";
import { UpdateParentSchema } from "@/modules/persons/parents";
import { parentService } from "@/modules/persons/parents/parent.service";

type Params = { params: Promise<{ parentId: string }> };

/**
 * PATCH /api/persons/parents/:parentId
 * Partially updates a parent (admin only).
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    await authorize("admin");
    const parentId = parseId((await params).parentId);
    const data = await parseBody(req, UpdateParentSchema);
    return NextResponse.json(await parentService.update(parentId, data));
  } catch (error) {
    return handleApiError(error);
  }
}
