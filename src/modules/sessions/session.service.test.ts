import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  session: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  sessionTimeChange: { deleteMany: vi.fn() },
  attendance: { count: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({
  default: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}));

import { sessionService } from "./session.service";

const setSession = (startTime: string, attended: string[]) =>
  tx.session.findUnique.mockResolvedValue({
    startTime: new Date(startTime),
    endTime: new Date("2026-06-30T00:00:00.000Z"),
    attendances: attended.map((studentId) => ({ studentId })),
    class: {
      classStudents: [
        {
          studentId: "alice",
          startDate: new Date("2026-06-10"),
          endDate: null,
        },
      ],
    },
  });
const moveTo = (startTime: string) =>
  sessionService.update(
    "session",
    {
      teacherId: "teacher",
      startTime: new Date(startTime),
      endTime: new Date("2026-06-30T00:00:00.000Z"),
      status: "Scheduled",
      cancellationReason: undefined,
      changeReason: undefined,
    },
    null,
  );

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-06-15T04:00:00.000Z") });
  vi.resetAllMocks();
});
afterEach(() => vi.useRealTimers());

describe("SessionService.update", () => {
  it("keeps recorded attendance on a past day the student was enrolled", async () => {
    setSession("2026-06-12T02:00:00.000Z", ["alice"]);
    for (const start of ["2026-06-16T02:00:00Z", "2026-06-09T02:00:00Z"]) {
      await expect(moveTo(start)).rejects.toMatchObject({ status: 409 });
    }
    expect(tx.session.update).not.toHaveBeenCalled();
    await moveTo("2026-06-10T02:00:00Z");
    expect(tx.session.update).toHaveBeenCalledOnce();
  });

  it("moves a session freely without attendance that the move invalidates", async () => {
    setSession("2026-06-12T02:00:00.000Z", []);
    await moveTo("2026-06-16T02:00:00Z");
    setSession("2026-06-12T02:00:00.000Z", ["never-enrolled"]);
    await moveTo("2026-06-16T02:00:00Z");
    expect(tx.session.update).toHaveBeenCalledTimes(2);
  });
});

describe("SessionService.delete", () => {
  it("locks the session before checking for attendance", async () => {
    tx.attendance.count.mockResolvedValue(0);
    await sessionService.delete("session");
    expect(tx.$queryRaw.mock.calls[0][0].join()).toContain("FOR UPDATE");
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.attendance.count.mock.invocationCallOrder[0],
    );
    expect(tx.session.delete).toHaveBeenCalledOnce();
  });

  it("keeps a session with attendance", async () => {
    tx.attendance.count.mockResolvedValue(1);
    await expect(sessionService.delete("session")).rejects.toMatchObject({
      status: 409,
    });
    expect(tx.session.delete).not.toHaveBeenCalled();
  });
});
