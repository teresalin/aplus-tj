import { describe, expect, it } from "vitest";
import { calendarView, calendarViews } from "./calendar-view";

describe("calendarView", () => {
  it("follows the screen size until the user picks a view", () => {
    expect(calendarView(null, false)).toBe("month");
    expect(calendarView(null, true)).toBe("agenda");
    expect(calendarView("day", false)).toBe("day");
    expect(calendarView("day", true)).toBe("day");
  });

  it("replaces Work Week when the window shrinks to a phone", () => {
    expect(calendarView("work_week", false)).toBe("work_week");
    expect(calendarViews(true)).not.toContain("work_week");
    expect(calendarViews(true)).toContain(calendarView("work_week", true));
  });
});
