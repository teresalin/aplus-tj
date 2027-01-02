"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import React from "react";

import { usePendingAction } from "@/hooks/use-pending-action";

type SetValues<V> = React.Dispatch<React.SetStateAction<V>>;

interface FormDialogProps<V> {
  open: boolean;
  title: string;
  /** Values the form starts from each time the dialog opens. */
  initialValues: V;
  onClose: () => void;
  onSubmit: (values: V) => Promise<void>;
  /** Extra check for input the browser can't validate, such as date/time pickers. */
  canSubmit?: (values: V) => boolean;
  /** Renders the form fields for the current values. */
  children: (values: V, setValues: SetValues<V>) => React.ReactNode;
}

/**
 * The dialog left open once `finished` is done. A request can finish after its
 * dialog was cancelled and another one opened, which then stays open.
 */
export function closeIfCurrent<T>(current: T | null, finished: T | null) {
  return current === finished ? null : current;
}

/**
 * A dialog wrapping a form with Cancel/Save actions. The form's state lives
 * inside the dialog content, which is mounted again for every opening, so each
 * starts fresh from `initialValues`.
 */
export default function FormDialog<V>({
  open,
  onClose,
  ...contentProps
}: FormDialogProps<V>) {
  const titleId = React.useId();
  // Counts openings: reopened while it still animates out, MUI keeps the content.
  const [openings, setOpenings] = React.useState(0);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpenings(openings + 1);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      <FormDialogContent
        key={openings}
        titleId={titleId}
        onClose={onClose}
        {...contentProps}
      />
    </Dialog>
  );
}

function FormDialogContent<V>({
  titleId,
  title,
  initialValues,
  onClose,
  onSubmit,
  canSubmit,
  children,
}: Omit<FormDialogProps<V>, "open"> & { titleId: string }) {
  const [values, setValues] = React.useState(initialValues);
  const [submit, submitting] = usePendingAction(onSubmit);
  const complete = canSubmit?.(values) ?? true;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (complete) void submit(values);
  };

  return (
    // A flex column, so long forms scroll while the buttons stay in view.
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>{children(values, setValues)}</DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={submitting || !complete}
        >
          {submitting ? "Saving…" : "Save"}
        </Button>
      </DialogActions>
    </Box>
  );
}
