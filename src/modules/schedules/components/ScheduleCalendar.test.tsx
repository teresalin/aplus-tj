import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ScheduleCalendar from "./ScheduleCalendar";

const screen = vi.hoisted(() => ({ narrow: false }));
vi.mock("@/hooks/use-hydrated", () => ({ useHydrated: () => true }));
vi.mock("@mui/material/useMediaQuery", () => ({
  default: () => screen.narrow,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const calendar = (narrow: boolean, cancelled: boolean) => {
  screen.narrow = narrow;
  const start = new Date();
  return render(
    <ScheduleCalendar
      sessions={[{ id: "s1", title: "Math", start, end: start, cancelled }]}
    />,
  );
};

describe("ScheduleCalendar", () => {
  it("shows the agenda on phones and the month elsewhere", () => {
    expect(calendar(true, false)).toContain("rbc-agenda-view");
    expect(calendar(false, false)).toContain("rbc-month-view");
  });

  it("links agenda sessions, so the keyboard can open them", () => {
    expect(calendar(true, false)).toContain('href="/sessions/s1"');
  });

  it("marks only cancelled sessions", () => {
    expect(calendar(true, true)).toMatch(/class="[^"]*\bcancelled\b/);
    expect(calendar(true, false)).not.toMatch(/class="[^"]*\bcancelled\b/);
  });
});
