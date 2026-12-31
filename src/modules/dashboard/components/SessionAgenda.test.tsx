import { renderToStaticMarkup as render } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import SessionAgenda from "./SessionAgenda";

const browser = vi.hoisted(() => ({ hydrated: true }));
vi.mock("@/hooks/use-hydrated", () => ({
  useHydrated: () => browser.hydrated,
}));
afterEach(() => {
  browser.hydrated = true;
});

const session = (status: "Scheduled" | "Cancelled") => ({
  id: "s1",
  startTime: new Date(),
  endTime: new Date(),
  status,
  className: "Math",
  teacherName: "Test Teacher",
});

describe("SessionAgenda", () => {
  it("waits for the browser, whose timezone decides the days", () => {
    browser.hydrated = false;
    expect(render(<SessionAgenda sessions={[]} />)).not.toContain("Today");
  });

  it("says so when today is empty", () => {
    expect(render(<SessionAgenda sessions={[]} />)).toContain(
      "No sessions today.",
    );
  });

  it("links sessions and marks only cancelled ones", () => {
    const scheduled = render(
      <SessionAgenda sessions={[session("Scheduled")]} />,
    );
    expect(scheduled).toContain('href="/sessions/s1"');
    expect(scheduled).not.toContain("No sessions today.");
    expect(scheduled).not.toContain("Cancelled");
    expect(
      render(<SessionAgenda sessions={[session("Cancelled")]} />),
    ).toContain("Cancelled");
  });
});
