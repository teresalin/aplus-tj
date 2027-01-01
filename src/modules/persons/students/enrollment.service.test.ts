import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  student: { findUnique: vi.fn() },
  session: { findFirst: vi.fn() },
  classStudent: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock("@/lib/prisma", () => ({
  default: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}));

import { enrollmentService } from "./enrollment.service";

const period = (startDate: string, endDate?: string) => ({
  startDate: new Date(startDate),
  endDate: endDate ? new Date(endDate) : null,
});
const enrolled = (studentId: string, ...dates: Parameters<typeof period>) => ({
  id: `${studentId}-enrollment`,
  classId: "class",
  studentId,
  ...period(...dates),
});
const setClass = (capacity: number | null, active = true) =>
  tx.$queryRaw.mockResolvedValue([{ id: "class", capacity, active }]);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-06-15T04:00:00.000Z") });
  vi.resetAllMocks();
  setClass(2);
  tx.student.findUnique.mockResolvedValue({ id: "alice" });
  tx.session.findFirst.mockResolvedValue(null);
  tx.classStudent.findMany.mockResolvedValue([]);
});
afterEach(() => vi.useRealTimers());

describe("EnrollmentService.create", () => {
  const enroll = (startDate = "2026-06-15") =>
    enrollmentService.create("alice", {
      classId: "class",
      startDate: new Date(startDate),
    });

  it("refuses a missing student and a missing or inactive class", async () => {
    tx.student.findUnique.mockResolvedValueOnce(null);
    await expect(enroll()).rejects.toThrow("Student not found");
    tx.$queryRaw.mockResolvedValueOnce([]);
    await expect(enroll()).rejects.toThrow("Class not found");
    setClass(2, false);
    await expect(enroll()).rejects.toThrow("Class not found");
    expect(tx.classStudent.create).not.toHaveBeenCalled();
  });

  it("refuses a student already in the class, but not one coming back", async () => {
    tx.classStudent.findMany.mockResolvedValue([
      enrolled("alice", "2026-01-01", "2026-05-31"),
    ]);
    await expect(enroll("2026-05-31")).rejects.toThrow("already enrolled");
    await enroll("2026-06-01");
    expect(tx.classStudent.create).toHaveBeenCalledTimes(1);
  });

  it("refuses a full class unless it has no limit", async () => {
    tx.classStudent.findMany.mockResolvedValue([
      enrolled("bob", "2026-01-01"),
      enrolled("carol", "2026-07-01"),
    ]);
    await expect(enroll()).rejects.toThrow("full during those dates");
    setClass(null);
    await enroll();
    expect(tx.classStudent.create).toHaveBeenCalledTimes(1);
  });

  it("counts places from the school's today", async () => {
    vi.setSystemTime(new Date("2026-06-15T16:00:00.000Z")); // June 16th in Taipei
    tx.classStudent.findMany.mockResolvedValue([
      enrolled("bob", "2026-01-01", "2026-06-15"),
      enrolled("carol", "2026-01-01"),
    ]);
    await enroll("2026-06-01");
    expect(tx.classStudent.create).toHaveBeenCalled();
  });

  it("ignores how full the class was in the past", async () => {
    tx.classStudent.findMany.mockResolvedValue([
      enrolled("bob", "2026-01-01", "2026-06-14"),
      enrolled("carol", "2026-01-01"),
    ]);
    await enroll("2026-02-01");
    expect(tx.classStudent.create).toHaveBeenCalled();
  });
});

describe("EnrollmentService.update", () => {
  const change = (...dates: Parameters<typeof period>) =>
    enrollmentService.update("alice", "alice-enrollment", period(...dates));

  it("unenrolls from an overfull class, but refuses to take new days in it", async () => {
    setClass(1);
    tx.classStudent.findMany.mockResolvedValue([enrolled("bob", "2026-01-01")]);
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-01-01"),
    );
    await change("2026-01-01", "2026-06-15");
    expect(tx.classStudent.update).toHaveBeenCalledTimes(1);

    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-01-01", "2026-06-15"),
    );
    await expect(change("2026-01-01")).rejects.toThrow("full");
  });

  it("shortens one of two overlapping enrollments, but can't extend it", async () => {
    tx.classStudent.findMany.mockResolvedValue([
      enrolled("alice", "2026-03-01"),
    ]);
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-01-01"),
    );
    await change("2026-01-01", "2026-06-15");
    expect(tx.classStudent.update).toHaveBeenCalledTimes(1);
    await expect(change("2025-12-01", "2026-06-15")).rejects.toThrow(
      "already enrolled",
    );
  });

  it("compares older rows that start at a time of day by their day", async () => {
    setClass(1);
    tx.classStudent.findMany.mockResolvedValue([enrolled("bob", "2026-01-01")]);
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-06-15T08:00:00Z"),
    );
    await change("2026-06-15", "2026-06-15");
    expect(tx.classStudent.update).toHaveBeenCalledTimes(1);
    // A session earlier that day counts as during the enrollment.
    const { startTime, NOT } = tx.session.findFirst.mock.calls[0][0].where;
    expect(startTime.gte).toEqual(new Date("2026-06-14T16:00:00.000Z"));
    // The last day ends at midnight in Taipei.
    expect(NOT.startTime.lt).toEqual(new Date("2026-06-15T16:00:00.000Z"));

    setClass(null);
    tx.classStudent.findMany.mockResolvedValue([
      enrolled("alice", "2026-06-20T08:00:00Z"),
    ]);
    await expect(change("2026-06-10", "2026-06-20")).rejects.toThrow(
      "already enrolled",
    );
  });

  it("changes only the student's own enrollment, compared with the others", async () => {
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-01-01"),
    );
    await change("2026-01-01", "2026-06-15");
    for (const [{ where }] of tx.classStudent.findFirst.mock.calls) {
      expect(where).toEqual({ id: "alice-enrollment", studentId: "alice" });
    }
    expect(tx.classStudent.findMany.mock.calls[0][0].where).toEqual({
      classId: "class",
      id: { not: "alice-enrollment" },
    });
  });

  it("refuses dates that leave out recorded attendance", async () => {
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-01-01"),
    );
    tx.session.findFirst.mockResolvedValue({
      startTime: new Date("2026-06-10T10:00:00.000Z"),
    });
    await expect(change("2026-01-01", "2026-06-09")).rejects.toThrow(
      "2026-06-10",
    );
    // Only sessions the student attended: absences may be corrected away.
    expect(tx.session.findFirst.mock.calls[0][0].where).toEqual({
      classId: "class",
      attendances: { some: { studentId: "alice" } },
      startTime: { gte: new Date("2025-12-31T16:00:00.000Z") },
      NOT: {
        startTime: {
          gte: new Date("2025-12-31T16:00:00.000Z"),
          lt: new Date("2026-06-09T16:00:00.000Z"),
        },
      },
    });
    expect(tx.classStudent.update).not.toHaveBeenCalled();
  });
});

describe("EnrollmentService.delete", () => {
  const remove = () => enrollmentService.delete("alice", "alice-enrollment");

  it("keeps an enrollment the class has met during", async () => {
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-01-01"),
    );
    tx.session.findFirst.mockResolvedValue({ id: "session" });
    await expect(remove()).rejects.toThrow("can't be deleted");
    expect(tx.session.findFirst.mock.calls[0][0].where).toEqual({
      classId: "class",
      startTime: { gte: new Date("2025-12-31T16:00:00.000Z") },
      OR: [
        { status: "Scheduled", startTime: { lte: new Date() } },
        { attendances: { some: { studentId: "alice" } } },
      ],
    });
    expect(tx.classStudent.delete).not.toHaveBeenCalled();
  });

  it("deletes one it hasn't, and only the student's own", async () => {
    await expect(remove()).rejects.toThrow("Enrollment not found");
    tx.classStudent.findFirst.mockResolvedValue(
      enrolled("alice", "2026-07-01"),
    );
    await remove();
    expect(tx.classStudent.delete).toHaveBeenCalledTimes(1);
    for (const [{ where }] of tx.classStudent.findFirst.mock.calls) {
      expect(where).toEqual({ id: "alice-enrollment", studentId: "alice" });
    }
  });
});
