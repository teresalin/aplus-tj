import React from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ mutate: vi.fn(), dialog: vi.fn() }));
vi.mock("@/hooks/use-api-mutation", () => ({
  useApiMutation: () => mocks.mutate,
}));
vi.mock("@/components/FormDialog", async (original) => ({
  ...(await original<object>()),
  default: (props: object) => {
    mocks.dialog(props);
    return null;
  },
}));

import type { Parent } from "@/modules/persons/parents";
import EditParentButton from "./EditParentButton";
import { toParentFormValues } from "./ParentFormFields";

const at = new Date("2026-01-01T00:00:00Z");
const parent: Parent = {
  id: "mei",
  parentId: null,
  createdAt: at,
  updatedAt: at,
  person: {
    id: "mei",
    name: "Test Mei",
    preferredName: null,
    gender: "Female",
    phone: "0900",
    email: "mei@example.test",
    dateOfBirth: new Date("1985-03-02T00:00:00Z"),
    notes: null,
    active: true,
    createdAt: at,
    updatedAt: at,
  },
};

afterEach(() => vi.restoreAllMocks());

/** Saves from an open dialog, and returns the calls that change which one is open. */
async function save(succeeds: boolean) {
  const opening = { parent };
  const setOpening = vi.fn();
  // Static rendering keeps no state, so the test holds it.
  vi.spyOn(React, "useState").mockImplementationOnce(() => [
    opening,
    setOpening,
  ]);
  mocks.mutate.mockReset().mockResolvedValue(succeeds);
  // Someone else saved notes since the dialog opened.
  const person = { ...parent.person, notes: "Newer" };
  render(<EditParentButton parent={{ ...parent, person }} />);
  const { open, onSubmit } = mocks.dialog.mock.lastCall![0];
  expect(open).toBe(true);
  await onSubmit({ ...toParentFormValues(parent), phone: "0922" });
  return { opening, updates: setOpening.mock.calls.map(([update]) => update) };
}

it("closes only the dialog that was saved", async () => {
  const { opening, updates } = await save(true);
  // The newer notes stay as they are.
  expect(mocks.mutate.mock.calls[0][0].body).toEqual({ phone: "0922" });
  expect(updates).toHaveLength(1);
  expect(updates[0](opening)).toBeNull();
  const reopened = { parent };
  expect(updates[0](reopened)).toBe(reopened);
});

it("keeps the dialog open when the save fails", async () => {
  expect((await save(false)).updates).toEqual([]);
});
