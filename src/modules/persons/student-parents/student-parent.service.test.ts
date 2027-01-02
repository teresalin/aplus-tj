import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  studentParent: { create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({
  default: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}));

import { LinkParentSchema } from "./schema";
import { studentParentService } from "./student-parent.service";

const parentId = "465c0f75-84d4-4651-af01-ea7f1e2d9cf0";
const newParent = {
  name: "Test Mei",
  gender: "Female",
  dateOfBirth: "1985-03-02",
  phone: "0900",
  email: "mei@example.test",
};
const link = (who: object, billingContact = false) =>
  studentParentService.link(
    "alice",
    LinkParentSchema.parse({ ...who, relationship: "Mother", billingContact }),
  );
const duplicate = (target: string[]) =>
  new Prisma.PrismaClientKnownRequestError("database error", {
    code: "P2002",
    clientVersion: Prisma.prismaVersion.client,
    meta: { target },
  });
const clearing = {
  where: { studentId: "alice", billingContact: true },
  data: { billingContact: false },
};

beforeEach(() => {
  vi.resetAllMocks();
  tx.$queryRaw.mockResolvedValue([{ id: "alice" }]);
});

describe("LinkParentSchema", () => {
  it("needs either an existing parent or a new one", () => {
    const accepts = (who: object) =>
      LinkParentSchema.safeParse({
        ...who,
        relationship: "Mother",
        billingContact: false,
      }).success;
    expect(accepts({ parentId })).toBe(true);
    expect(accepts({ newParent })).toBe(true);
    expect(accepts({})).toBe(false);
    expect(accepts({ parentId, newParent })).toBe(false);
  });
});

describe("StudentParentService.link", () => {
  it("explains a pair that is already linked", async () => {
    tx.studentParent.create.mockRejectedValue(
      duplicate(["student_id", "parent_id"]),
    );
    await expect(link({ parentId })).rejects.toThrow("already linked");
  });

  it("creates a new parent with the link, and doesn't call a taken email a link", async () => {
    await link({ newParent });
    const { data } = tx.studentParent.create.mock.calls[0][0];
    expect(data.parent.create.person.create).toMatchObject({
      name: "Test Mei",
      dateOfBirth: new Date("1985-03-02T00:00:00Z"),
      active: true,
    });

    const taken = duplicate(["email"]);
    tx.studentParent.create.mockRejectedValue(taken);
    await expect(link({ newParent })).rejects.toBe(taken);
  });

  it("takes over the billing contact only when asked", async () => {
    await link({ parentId });
    expect(tx.studentParent.updateMany).not.toHaveBeenCalled();
    await link({ parentId }, true);
    expect(tx.studentParent.updateMany).toHaveBeenCalledWith(clearing);
  });

  it("refuses a missing student", async () => {
    tx.$queryRaw.mockResolvedValue([]);
    await expect(link({ parentId }, true)).rejects.toThrow("Student not found");
    expect(tx.studentParent.create).not.toHaveBeenCalled();
  });
});

describe("StudentParentService.update", () => {
  it("moves the billing contact, but leaves it alone for other changes", async () => {
    await studentParentService.update("alice", "mei", {
      relationship: "Guardian",
    });
    await studentParentService.update("alice", "mei", {
      billingContact: false,
    });
    expect(tx.studentParent.updateMany).not.toHaveBeenCalled();

    await studentParentService.update("alice", "mei", { billingContact: true });
    expect(tx.studentParent.updateMany).toHaveBeenCalledWith(clearing);
    expect(tx.studentParent.update).toHaveBeenLastCalledWith({
      where: { studentId_parentId: { studentId: "alice", parentId: "mei" } },
      data: { billingContact: true },
    });
  });
});
