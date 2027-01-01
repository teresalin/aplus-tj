import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const findClass = vi.hoisted(() => vi.fn());
const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  session: { findFirst: vi.fn() },
  attendance: { createMany: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({
  default: {
    $transaction: (run: (client: typeof tx) => unknown) => run(tx),
    class: { findFirst: findClass },
  },
}));

import { attendanceService } from "./attendance.service";
import { canRecordAttendance } from "./permissions";
import { RecordAttendanceSchema } from "./schema";

const enrolled = (studentId: string, startDate: string, endDate?: string) => ({
  studentId,
  startDate: new Date(startDate),
  endDate: endDate ? new Date(endDate) : null,
});
const setSession = (overrides = {}) =>
  tx.session.findFirst.mockResolvedValue({
    startTime: new Date("2026-06-15T02:00:00.000Z"),
    status: "Scheduled",
    teacher: { person: { email: "Teacher@school.test" } },
    attendances: [{ studentId: "alice" }],
    class: {
      classStudents: [
        enrolled("alice", "2026-01-01"),
        enrolled("bob", "2026-06-15"),
        enrolled("carol", "2026-01-01", "2026-06-15"),
        enrolled("left", "2026-01-01", "2026-06-14"),
        enrolled("later", "2026-06-16"),
      ],
    },
    ...overrides,
  });

const admin = { role: "admin", email: "admin@school.test" } as const;
const teacher = { role: "teacher", email: "teacher@school.test" } as const;
const record = (
  marks: Record<string, boolean>,
  user: Parameters<typeof attendanceService.record>[2] = admin,
) =>
  attendanceService.record(
    "session",
    {
      students: Object.entries(marks).map(([studentId, present]) => ({
        studentId,
        present,
      })),
    },
    user,
  );
const expectNothingWritten = () => {
  expect(tx.attendance.createMany).not.toHaveBeenCalled();
  expect(tx.attendance.deleteMany).not.toHaveBeenCalled();
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-06-15T04:00:00.000Z") });
  vi.resetAllMocks();
  setSession();
});
afterEach(() => vi.useRealTimers());

describe("AttendanceService.getWeek", () => {
  it("reads sessions from Sunday to Sunday at the school", async () => {
    await attendanceService.getWeek("class", new Date("2026-09-27"));
    const { classStudents, sessions } = findClass.mock.calls[0][0].select;
    expect(sessions.where.startTime).toEqual({
      gte: new Date("2026-09-26T16:00:00.000Z"),
      lt: new Date("2026-10-03T16:00:00.000Z"),
    });
    // Enrollment dates are date-only, so they compare with the day itself.
    expect(classStudents.where.startDate).toEqual({
      lt: new Date("2026-10-04"),
    });
  });
});

describe("AttendanceService.record", () => {
  it("locks first, then adds and removes only what was asked", async () => {
    await record({ alice: false, bob: true });
    expect(tx.$queryRaw.mock.calls[0][0].join()).toContain("FOR UPDATE");
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.session.findFirst.mock.invocationCallOrder[0],
    );
    expect(tx.attendance.createMany).toHaveBeenCalledWith({
      data: [{ sessionId: "session", studentId: "bob" }],
    });
    expect(tx.attendance.deleteMany).toHaveBeenCalledWith({
      where: { sessionId: "session", studentId: { in: ["alice"] } },
    });
  });

  it("doesn't record a present student twice", async () => {
    await record({ alice: true });
    expect(tx.attendance.createMany).toHaveBeenCalledWith({ data: [] });
  });

  it("accepts the first and last day of an enrollment, and no day outside", async () => {
    await record({ bob: true, carol: true });
    vi.clearAllMocks();
    for (const id of ["left", "later", "stranger"]) {
      await expect(record({ bob: true, [id]: true })).rejects.toMatchObject({
        status: 409,
      });
      await expect(record({ [id]: false })).rejects.toMatchObject({
        status: 409,
      });
    }
    expectNothingWritten();
  });

  it("refuses a missing, cancelled or future session", async () => {
    tx.session.findFirst.mockResolvedValueOnce(null);
    await expect(record({ bob: true })).rejects.toThrow("Session not found");
    setSession({ status: "Cancelled" });
    await expect(record({ bob: true })).rejects.toThrow("cancelled");
    setSession({ startTime: new Date("2026-06-15T04:00:01.000Z") });
    await expect(record({ bob: true })).rejects.toThrow("once the session");
    expectNothingWritten();
  });

  it("lets a teacher record only sessions they teach", async () => {
    await record({ bob: true }, teacher);
    vi.clearAllMocks();
    await expect(
      record({ bob: true }, { ...teacher, email: "other@school.test" }),
    ).rejects.toMatchObject({ status: 403 });
    expectNothingWritten();
  });
});

describe("canRecordAttendance", () => {
  it("never matches a missing email or a user without a staff role", () => {
    expect(canRecordAttendance({ role: "teacher", email: null }, null)).toBe(
      false,
    );
    expect(
      canRecordAttendance({ ...teacher, role: "user" }, teacher.email),
    ).toBe(false);
    expect(canRecordAttendance(admin, null)).toBe(true);
  });
});

describe("RecordAttendanceSchema", () => {
  const student = {
    studentId: "0b0f5f5e-6c0a-4b56-9d2f-0d8f5b0c1a11",
    present: true,
  };
  const valid = (students: unknown[]) =>
    RecordAttendanceSchema.safeParse({ students }).success;

  it("needs at least one student, each listed once with an explicit mark", () => {
    expect(valid([student])).toBe(true);
    expect(valid([])).toBe(false);
    expect(valid([student, { ...student, present: false }])).toBe(false);
    expect(valid([{ studentId: student.studentId }])).toBe(false);
  });

  it("treats an uppercase id as the same student", () => {
    const upper = { ...student, studentId: student.studentId.toUpperCase() };
    expect(RecordAttendanceSchema.parse({ students: [upper] })).toEqual({
      students: [student],
    });
    expect(valid([student, upper])).toBe(false);
  });
});
