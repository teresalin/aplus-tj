import { renderToStaticMarkup as render } from "react-dom/server";
import { expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requirePageAccess: vi.fn(),
  getById: vi.fn(),
  getStudents: vi.fn(),
  getOptions: vi.fn(),
}));
vi.mock("@/lib/authz", () => ({ requirePageAccess: mocks.requirePageAccess }));
vi.mock("@/modules/persons/parents/parent.service", () => ({
  parentService: { getById: mocks.getById },
}));
vi.mock("@/modules/persons/student-parents/student-parent.service", () => ({
  studentParentService: {
    getStudents: mocks.getStudents,
    getOptions: mocks.getOptions,
  },
}));
vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import ParentDetailsPage from "./page";

it("shows a parent to all staff, and Edit only to admins", async () => {
  mocks.getById.mockResolvedValue({
    id: "mei",
    person: {
      name: "Test Mei",
      gender: null,
      email: "mei@example.test",
      phone: null,
      notes: "Call after six",
      dateOfBirth: new Date("1985-03-02T00:00:00Z"),
    },
  });
  mocks.getStudents.mockResolvedValue([]);
  mocks.getOptions.mockResolvedValue([]);
  const pageFor = async (role: string) => {
    mocks.requirePageAccess.mockResolvedValue({ user: { role } });
    const parentId = "0b0f5f5e-6c0a-4b56-9d2f-0d8f5b0c1a11";
    const html = render(
      await ParentDetailsPage({ params: Promise.resolve({ parentId }) }),
    );
    expect(mocks.getById).toHaveBeenLastCalledWith(parentId);
    return html;
  };

  expect(await pageFor("admin")).toContain("Edit");
  expect(mocks.getOptions).toHaveBeenCalledTimes(1);
  const teacherPage = await pageFor("teacher");
  expect(teacherPage).toContain("Call after six");
  expect(teacherPage).not.toContain("Edit");
  // The list of every student is only for linking, so teachers don't get it.
  expect(mocks.getOptions).toHaveBeenCalledTimes(1);
});
