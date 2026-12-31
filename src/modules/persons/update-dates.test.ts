import { beforeEach, describe, expect, it, vi } from "vitest";

import { staffService } from "./staffs/staff.service";
import { studentService } from "./students/student.service";

const prisma = vi.hoisted(() => ({
  student: { findUnique: vi.fn(), update: vi.fn() },
  staff: { findUnique: vi.fn(), update: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ default: prisma }));

const start = new Date("2025-01-01");
const end = new Date("2025-06-30");
const beforeStart = new Date("2024-12-31");
const afterEnd = new Date("2025-07-01");

// Each case names the dates its model uses for the start and end of a stay.
describe.each([
  {
    model: "student",
    db: prisma.student,
    stored: { admissionDate: start, departureDate: end },
    update: (from?: Date, to?: Date | null) =>
      studentService.update("id", { admissionDate: from, departureDate: to }),
  },
  {
    model: "staff",
    db: prisma.staff,
    stored: { hireDate: start, leaveDate: end },
    update: (from?: Date, to?: Date | null) =>
      staffService.update("id", { hireDate: from, leaveDate: to }),
  },
])("updating a $model's dates", ({ db, stored, update }) => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.findUnique.mockResolvedValue(stored);
  });

  it.each([
    ["both dates", afterEnd, start],
    ["only the end, against the stored start", undefined, beforeStart],
    ["only the start, against the stored end", afterEnd, undefined],
  ])("rejects an end before the start: %s", async (_name, from, to) => {
    await expect(update(from, to)).rejects.toMatchObject({ status: 400 });
    expect(db.update).not.toHaveBeenCalled();
  });

  it.each([
    ["the same day", start, start],
    ["a cleared end", afterEnd, null],
    ["no dates", undefined, undefined],
  ])("accepts %s", async (_name, from, to) => {
    await update(from, to);
    expect(db.update).toHaveBeenCalledOnce();
  });
});
