import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ default: { assignment: { findMany } } }));

import { assignmentService } from "./assignment.service";

beforeEach(() => findMany.mockReset().mockResolvedValue([]));

describe("AssignmentService.getAll", () => {
  it.each([
    ["upcoming", { class: { active: true } }],
    ["past due", {}],
    ["all", {}],
  ] as const)("limits %s to the right classes", async (filter, some) => {
    await assignmentService.getAll(filter);
    expect(findMany.mock.calls[0][0].where.classAssignments).toEqual({ some });
  });
});
