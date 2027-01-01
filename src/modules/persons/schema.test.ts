import { describe, expect, it } from "vitest";

import { CreateParentSchema } from "./parents/schema";
import { CreateStaffSchema, UpdateStaffSchema } from "./staffs/schema";
import { UpdateStudentSchema } from "./students/schema";

// The database allows a person without an email (young students); the app
// still requires one for the people the school contacts.
const person = {
  name: "Chen Mei",
  gender: "Female",
  dateOfBirth: "1985-03-02",
};

const staff = {
  ...person,
  roleId: "465c0f75-84d4-4651-af01-ea7f1e2d9cf0",
  hireDate: "2024-08-01",
};

describe("email is required for parents and staff", () => {
  it.each([
    ["parent", CreateParentSchema, person],
    ["staff", CreateStaffSchema, staff],
  ] as const)("rejects a %s without an email", (_role, schema, input) => {
    for (const email of [undefined, ""]) {
      const result = schema.safeParse({ ...input, email });
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(
        ["email"],
      );
    }
  });

  it.each([
    ["parent", CreateParentSchema, person],
    ["staff", CreateStaffSchema, staff],
  ] as const)("accepts a %s with an email", (_role, schema, input) => {
    expect(schema.parse({ ...input, email: "Mei@Example.TEST" }).email).toBe(
      "mei@example.test",
    );
  });
});

describe.each([
  ["student", UpdateStudentSchema, "admissionDate", "departureDate"],
  ["staff", UpdateStaffSchema, "hireDate", "leaveDate"],
] as const)("updating a %s's dates", (_role, schema, start, end) => {
  it.each([
    ["an end before the start", { [start]: "2025-01-02", [end]: "2025-01-01" }],
    ["only the start", { [start]: "2025-01-01" }],
    ["only the end", { [end]: "2025-01-01" }],
    ["only a cleared end", { [end]: null }],
  ])("rejects %s", (_name, input) => {
    const result = schema.safeParse(input);
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      end,
    ]);
  });

  it.each([
    ["the same day", { [start]: "2025-01-01", [end]: "2025-01-01" }],
    ["a cleared end", { [start]: "2025-01-01", [end]: null }],
    ["no dates", {}],
  ])("accepts %s", (_name, input) => {
    expect(schema.safeParse(input).success).toBe(true);
  });
});

describe.each([
  ["student", UpdateStudentSchema],
  ["staff", UpdateStaffSchema],
] as const)("updating whether a %s is active", (_role, schema) => {
  it("accepts on and off, and leaves it out when it wasn't sent", () => {
    expect(schema.parse({ active: false })).toEqual({ active: false });
    expect(schema.parse({ active: true })).toEqual({ active: true });
    expect(schema.parse({})).toEqual({});
  });

  it("rejects anything that isn't a boolean", () => {
    expect(schema.safeParse({ active: "false" }).success).toBe(false);
    expect(schema.safeParse({ active: null }).success).toBe(false);
  });
});
