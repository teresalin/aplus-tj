import { describe, expect, it } from "vitest";

import { matchesPerson, searchedDetails } from "./search";

const mei = {
  id: "mei",
  name: "Test Mei",
  preferredName: "May",
  phone: "0900-123-456",
  email: "mei@example.test",
};

describe("matchesPerson", () => {
  it.each([
    ["", true],
    ["test m", true],
    [" MAY ", true],
    ["example.test", true],
    ["0900123", true],
    ["0900 123 456", true],
    ["(0900) 123", true],
    ["0911", false],
    ["Lin", false],
    ["-", true], // as typed in the phone number
  ])("%j: %s", (typed, expected) => {
    expect(matchesPerson(mei, typed)).toBe(expected);
  });

  it("copes with missing details", () => {
    const unknown = { ...mei, preferredName: null, phone: null, email: null };
    expect(matchesPerson(unknown, "0900")).toBe(false);
  });
});

describe("searchedDetails", () => {
  it("puts the search in the field it looks like", () => {
    expect(searchedDetails(" Test Mei ")).toEqual({ name: "Test Mei" });
    expect(searchedDetails("mei@example.test")).toEqual({
      email: "mei@example.test",
    });
    expect(searchedDetails("0900-123")).toEqual({ phone: "0900-123" });
  });
});
