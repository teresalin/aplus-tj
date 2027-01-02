import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AppRole } from "@/lib/auth/roles";

const update = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ default: { parent: { update } } }));
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { PATCH } from "./route";

const id = "465c0f75-84d4-4651-af01-ea7f1e2d9cf0";

function signInAs(role: AppRole) {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { email: `${role}@school.test`, role },
    expires: "2099-01-01",
  });
}

async function patch(body: unknown, parentId = id) {
  const response = await PATCH(
    new NextRequest(`http://localhost/api/persons/parents/${parentId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ parentId }) },
  );
  return { status: response.status, body: await response.json() };
}

const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const prismaError = (code: string, meta?: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError("database error", {
    code,
    clientVersion: Prisma.prismaVersion.client,
    meta,
  });

beforeEach(() => {
  update.mockReset().mockResolvedValue({ id });
  signInAs("admin");
});

describe("PATCH /api/persons/parents/:parentId", () => {
  it("refuses a teacher and changes nothing", async () => {
    signInAs("teacher");
    expect((await patch({ phone: "0922" })).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it("changes only the person fields that were sent", async () => {
    const { status } = await patch({
      email: " Mei@Example.TEST ",
      preferredName: "",
      active: false,
    });
    expect(status).toBe(200);
    expect(update.mock.calls[0][0]).toMatchObject({ where: { id } });
    expect(update.mock.calls[0][0].data).toEqual({
      person: { update: { email: "mei@example.test", preferredName: null } },
    });
  });

  it.each([
    ["a blank email", { email: "" }],
    ["a blank name", { name: " " }],
    ["a blank phone number", { phone: " " }],
    ["a birth date in the future", { dateOfBirth: daysFromNow(2) }],
    ["a birth date with a time", { dateOfBirth: "2000-01-01T00:00:00+08:00" }],
  ])("rejects %s", async (_name, body) => {
    expect((await patch(body)).status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it("explains a duplicate email", async () => {
    update.mockRejectedValue(prismaError("P2002", { target: ["email"] }));
    expect(await patch({ email: "taken@example.test" })).toEqual({
      status: 409,
      body: { error: "A record with this email already exists" },
    });
  });

  it("answers 404 for an unknown parent and 400 for a malformed id", async () => {
    update.mockRejectedValue(prismaError("P2025"));
    expect((await patch({ phone: "0922" })).status).toBe(404);
    expect((await patch({ phone: "0922" }, "nope")).status).toBe(400);
  });
});
