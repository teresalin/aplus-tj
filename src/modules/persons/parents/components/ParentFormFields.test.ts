import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { toParentChanges, toParentFormValues } from "./ParentFormFields";

const at = new Date("2026-01-01T00:00:00Z");
const parent = {
  id: "mei",
  parentId: null,
  createdAt: at,
  updatedAt: at,
  person: {
    id: "mei",
    name: "Test Mei",
    preferredName: "May",
    gender: null,
    phone: "0900",
    email: null,
    dateOfBirth: new Date("1985-03-02T00:00:00Z"),
    notes: null,
    active: true,
    createdAt: at,
    updatedAt: at,
  },
};

describe("toParentChanges", () => {
  const values = toParentFormValues(parent);

  it("sends nothing that stayed the same, including unknown details", () => {
    expect(toParentChanges(parent, values)).toEqual({});
    const samePick = { ...values, dateOfBirth: dayjs("1985-03-02") };
    expect(toParentChanges(parent, samePick)).toEqual({});
  });

  it("sends changed and cleared fields", () => {
    expect(
      toParentChanges(parent, {
        ...values,
        preferredName: "",
        dateOfBirth: dayjs("1985-03-03"),
      }),
    ).toEqual({ preferredName: "", dateOfBirth: "1985-03-03" });
  });
});
