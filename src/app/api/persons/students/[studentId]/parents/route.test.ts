import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  link: vi.fn(),
  update: vi.fn(),
  unlink: vi.fn(),
}));
vi.mock("@/modules/persons/student-parents/student-parent.service", () => ({
  studentParentService: service,
}));
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import type { AppRole } from "@/lib/auth/roles";
import { POST } from "./route";
import { DELETE, PATCH } from "./[parentId]/route";

const studentId = "465c0f75-84d4-4651-af01-ea7f1e2d9cf0";
const parentId = "0b0f5f5e-6c0a-4b56-9d2f-0d8f5b0c1a11";

const request = (method: string, body?: unknown) =>
  new NextRequest(`http://localhost/api/persons/students/${studentId}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

/** The status of each request, signed in as `role`. */
async function statuses(role: AppRole, pair = { studentId, parentId }) {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { email: `${role}@school.test`, role },
    expires: "2099-01-01",
  });
  const context = { params: Promise.resolve(pair) };
  const link = { parentId, relationship: "Mother", billingContact: true };
  const responses = await Promise.all([
    POST(request("POST", link), context),
    PATCH(request("PATCH", { billingContact: true }), context),
    DELETE(request("DELETE"), context),
  ]);
  return responses.map((response) => response.status);
}

beforeEach(() => {
  vi.resetAllMocks();
  service.link.mockResolvedValue({});
  service.update.mockResolvedValue({});
});

it("lets an admin link, change and remove a parent", async () => {
  expect(await statuses("admin")).toEqual([201, 200, 204]);
  expect(service.update).toHaveBeenCalledWith(studentId, parentId, {
    billingContact: true,
  });
  expect(service.unlink).toHaveBeenCalledWith(studentId, parentId);
});

it("refuses a teacher and malformed ids, and changes nothing", async () => {
  expect(await statuses("teacher")).toEqual([403, 403, 403]);
  const malformed = { studentId: "nope", parentId: "nope" };
  expect(await statuses("admin", malformed)).toEqual([400, 400, 400]);
  for (const method of Object.values(service)) {
    expect(method).not.toHaveBeenCalled();
  }
});
