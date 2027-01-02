import { renderToStaticMarkup as render } from "react-dom/server";
import { expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requirePageAccess: vi.fn(),
  getById: vi.fn(),
  getParents: vi.fn(),
  getOptions: vi.fn(),
}));
vi.mock("@/lib/authz", () => ({ requirePageAccess: mocks.requirePageAccess }));
vi.mock("@/modules/grades/grade.service", () => ({
  gradeService: { getAll: async () => [] },
}));
vi.mock("@/modules/persons/students/student.service", () => ({
  studentService: { getById: mocks.getById },
}));
vi.mock("@/modules/persons/student-parents/student-parent.service", () => ({
  studentParentService: {
    getParents: mocks.getParents,
    getOptions: mocks.getOptions,
  },
}));
vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import StudentDetailsPage from "./page";

it("shows a student's parents to all staff, and linking only to admins", async () => {
  mocks.getById.mockResolvedValue({
    id: "alice",
    admissionDate: new Date("2025-01-01T00:00:00Z"),
    departureDate: null,
    grade: { id: "grade", name: "Grade 3" },
    person: {
      name: "Test Alice",
      dateOfBirth: new Date("2016-05-10T00:00:00Z"),
    },
    _count: { classStudents: 0 },
  });
  mocks.getParents.mockResolvedValue([
    {
      id: "link",
      relationship: "Mother",
      billingContact: true,
      person: { id: "mei", name: "Test Mei", phone: "0900", email: null },
    },
  ]);
  mocks.getOptions.mockResolvedValue([]);
  const pageFor = async (role: string) => {
    mocks.requirePageAccess.mockResolvedValue({ user: { role } });
    const studentId = "0b0f5f5e-6c0a-4b56-9d2f-0d8f5b0c1a11";
    return render(
      await StudentDetailsPage({ params: Promise.resolve({ studentId }) }),
    );
  };

  expect(await pageFor("admin")).toContain("Link parent");
  expect(mocks.getOptions).toHaveBeenCalledExactlyOnceWith("parent");

  const teacherPage = await pageFor("teacher");
  expect(teacherPage).toContain("Test Mei");
  expect(teacherPage).not.toContain("Link parent");
  // The list of every parent is only for linking, so teachers don't get it.
  expect(mocks.getOptions).toHaveBeenCalledTimes(1);
});
