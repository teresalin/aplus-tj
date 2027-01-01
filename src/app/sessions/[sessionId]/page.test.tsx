import { renderToStaticMarkup as render } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requirePageAccess: vi.fn(),
  getDetail: vi.fn(),
}));
vi.mock("@/lib/authz", () => ({ requirePageAccess: mocks.requirePageAccess }));
vi.mock("@/modules/sessions/session.service", () => ({
  sessionService: { getDetail: mocks.getDetail },
}));
vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import SessionPage from "./page";

const student = { id: "alice", name: "Test Alice" };
const page = async (overrides = {}) => {
  mocks.getDetail.mockResolvedValue({
    id: "session",
    startTime: new Date("2026-06-15T02:00:00.000Z"),
    endTime: new Date("2026-06-15T03:00:00.000Z"),
    status: "Scheduled",
    cancellationReason: null,
    class: { id: "class", name: "Test English" },
    teacher: { id: "t", name: "Test Teacher", email: "teacher@school.test" },
    started: true,
    present: [],
    absent: [student],
    enrolled: [student],
    timeChanges: [],
    ...overrides,
  });
  const params = Promise.resolve({
    sessionId: "0b0f5f5e-6c0a-4b56-9d2f-0d8f5b0c1a11",
  });
  return render(await SessionPage({ params }));
};
const signInAs = (role: string, email: string) =>
  mocks.requirePageAccess.mockResolvedValue({ user: { role, email } });

beforeEach(() => signInAs("admin", "admin@school.test"));

describe("SessionPage", () => {
  it("offers recording to admins and the session's teacher", async () => {
    expect(await page()).toContain("Record attendance");
    signInAs("teacher", "teacher@school.test");
    expect(await page()).toContain("Record attendance");
    signInAs("teacher", "other@school.test");
    expect(await page()).not.toContain("Record attendance");
  });

  it("offers no recording when cancelled or nobody is enrolled", async () => {
    for (const overrides of [
      { status: "Cancelled", absent: [] },
      { absent: [], enrolled: [] },
    ]) {
      const html = await page(overrides);
      expect(html).not.toContain("Record attendance");
      expect(html).not.toContain("Not yet taken");
    }
  });

  it("shows a future session as not yet taken", async () => {
    const html = await page({ started: false });
    expect(html).toContain("Not yet taken");
    expect(html).not.toContain("Absent");
    expect(html).not.toContain("Record attendance");
  });
});
