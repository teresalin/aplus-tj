import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const model = () => ({
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
  });
  return { student: model(), staff: model() };
});
vi.mock("@/lib/prisma", () => ({ default: db }));

import { selectableTeachers } from "./staffs";
import { staffService } from "./staffs/staff.service";
import { studentService } from "./students/student.service";

beforeEach(() => vi.resetAllMocks());

describe.each([
  ["student", db.student, studentService],
  ["staff", db.staff, staffService],
] as const)("updating a %s", (_role, model, service) => {
  const savedPerson = async (data: { active?: boolean; name?: string }) => {
    model.findUnique.mockResolvedValue({ id: "p" });
    await service.update("p", data);
    return model.update.mock.calls[0][0].data.person.update;
  };

  it("saves active and inactive", async () => {
    expect(await savedPerson({ active: false })).toEqual({ active: false });
    model.update.mockClear();
    expect(await savedPerson({ active: true })).toEqual({ active: true });
  });

  it("keeps the status when it isn't sent", async () => {
    expect(await savedPerson({ name: "Mei" })).toEqual({ name: "Mei" });
  });
});

describe("teachers to choose from", () => {
  it("leaves out inactive staff, except the one already chosen", async () => {
    db.staff.findMany.mockResolvedValue([
      { id: "a", person: { name: "An", active: true } },
      { id: "b", person: { name: "Bo", active: false } },
      { id: "c", person: { name: "Cy", active: false } },
    ]);
    const teachers = await staffService.getOptions();
    const ids = (selected: string) =>
      selectableTeachers(teachers, selected).map((t) => t.id);
    expect(ids("")).toEqual(["a"]);
    expect(ids("b")).toEqual(["a", "b"]);
  });
});
