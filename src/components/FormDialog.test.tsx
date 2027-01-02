import React from "react";
import { afterEach, expect, it, vi } from "vitest";

import FormDialog from "./FormDialog";

afterEach(() => vi.restoreAllMocks());

/** One render after `openings` openings: the form's key, and the counter's update. */
function renderDialog(openings: number, wasOpen: boolean, open: boolean) {
  const setOpenings = vi.fn();
  // There is no DOM here, so the test holds the dialog's state.
  vi.spyOn(React, "useId").mockReturnValue("title");
  vi.spyOn(React, "useState")
    .mockImplementationOnce(() => [openings, setOpenings])
    .mockImplementationOnce(() => [wasOpen, vi.fn()]);
  const dialog = FormDialog({
    open,
    title: "Edit",
    initialValues: {},
    onClose: vi.fn(),
    onSubmit: vi.fn(),
    children: () => null,
  }) as React.ReactElement<{ children: React.ReactElement }>;
  return {
    formKey: dialog.props.children.key,
    update: setOpenings.mock.calls[0]?.[0],
  };
}

// React drops a form's input when its key changes. Without that, a dialog
// reopened while it still closes would show the cancelled input.
it("gives the form a new key each time the dialog opens", () => {
  const reopened = renderDialog(1, false, true);
  expect(reopened).toEqual({ formKey: "1", update: 2 });
  expect(renderDialog(2, true, true)).toEqual({
    formKey: "2",
    update: undefined,
  });
});

it("keeps the form while the dialog closes", () => {
  expect(renderDialog(1, true, false)).toEqual({
    formKey: "1",
    update: undefined,
  });
});
