import { renderToStaticMarkup as render } from "react-dom/server";
import type { CalendarProps } from "react-big-calendar";
import { describe, expect, it, vi } from "vitest";
import ScheduleCalendar from "./ScheduleCalendar";

const screen = vi.hoisted(() => ({ narrow: false }));
const push = vi.hoisted(() => vi.fn());
const calendarProps = vi.hoisted(() => ({ current: {} as CalendarProps }));
vi.mock("react-big-calendar", async (importOriginal) => {
  const original = await importOriginal<typeof import("react-big-calendar")>();
  return {
    ...original,
    Calendar: (props: CalendarProps) => {
      calendarProps.current = props;
      return <original.Calendar {...props} />;
    },
  };
});
vi.mock("@/hooks/use-hydrated", () => ({ useHydrated: () => true }));
vi.mock("@mui/material/useMediaQuery", () => ({
  default: () => screen.narrow,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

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

  it("opens a focused time-grid session with Enter, once", () => {
    calendar(false, false);
    const { events, onKeyPressEvent } = calendarProps.current;
    const session = events![0];
    const box = {};
    const press = (key: string, target: object) =>
      onKeyPressEvent!(session, {
        key,
        target,
        currentTarget: box,
      } as unknown as React.SyntheticEvent<HTMLElement>);

    press("a", box);
    // A link inside the event navigates by itself.
    press("Enter", {});
    expect(push).not.toHaveBeenCalled();

    press("Enter", box);
    expect(push.mock.calls).toEqual([["/sessions/s1"]]);
  });

  it("marks only cancelled sessions", () => {
    expect(calendar(true, true)).toMatch(/class="[^"]*\bcancelled\b/);
    expect(calendar(true, false)).not.toMatch(/class="[^"]*\bcancelled\b/);
  });
});
