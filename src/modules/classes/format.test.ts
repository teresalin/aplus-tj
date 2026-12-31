import { describe, expect, it } from "vitest";
import { formatClassSize } from "./format";

describe("formatClassSize", () => {
  it("leaves out a missing capacity, but not a capacity of 0", () => {
    expect(formatClassSize(3, 12)).toBe("3 of 12");
    expect(formatClassSize(3, 0)).toBe("3 of 0");
    expect(formatClassSize(3, null)).toBe("3");
  });
});
