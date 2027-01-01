import { describe, expect, it } from "vitest";

import { dueDateFilter, parseAssignmentFilter } from "./constants";

describe("parseAssignmentFilter", () => {
  it("accepts known filters and defaults to all", () => {
    expect(parseAssignmentFilter("past due")).toBe("past due");
    expect(parseAssignmentFilter(["upcoming"])).toBe("upcoming");
    expect(parseAssignmentFilter("overdue")).toBe("all");
    expect(parseAssignmentFilter(undefined)).toBe("all");
  });
});

describe("dueDateFilter", () => {
  const now = new Date("2026-09-27T12:00:00.000Z");

  it("keeps an assignment upcoming until its due day is over", () => {
    // Due dates are stored as UTC midnight, so one due today is this value.
    const today = new Date("2026-09-27T00:00:00.000Z");
    expect(dueDateFilter("upcoming", now)).toEqual({ gte: today });
    expect(dueDateFilter("past due", now)).toEqual({ lt: today });
    expect(dueDateFilter("all", now)).toBeUndefined();
    // Midnight in Taipei ends the due day.
    const midnight = new Date("2026-09-27T16:00:00.000Z");
    expect(dueDateFilter("past due", midnight)).toEqual({
      lt: new Date("2026-09-28"),
    });
  });
});
