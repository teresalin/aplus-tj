"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormGroup from "@mui/material/FormGroup";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";

export interface RosterEntry {
  id: string;
  name: string;
  /** Whether attendance is recorded for the student. */
  present: boolean;
}

/** The checkboxes the user touched, by student id. */
type Marks = Record<string, boolean>;

/** The students whose mark differs from what is recorded. */
export function changedMarks(roster: RosterEntry[], marks: Marks) {
  return roster
    .filter(({ id, present }) => (marks[id] ?? present) !== present)
    .map(({ id, name, present }) => ({ id, name, present: !present }));
}

export function AttendanceFields({
  roster,
  marks,
  onMark,
}: {
  roster: RosterEntry[];
  marks: Marks;
  onMark: (id: string, present: boolean) => void;
}) {
  const removed = changedMarks(roster, marks).filter((s) => !s.present);

  return (
    <>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Tick everyone who attended. Students enrolled on this session&apos;s
        date are listed.
      </Typography>
      <FormGroup>
        {roster.map(({ id, name, present }) => (
          <FormControlLabel
            key={id}
            label={name}
            sx={{ overflowWrap: "anywhere" }}
            control={
              <Checkbox
                checked={marks[id] ?? present}
                onChange={(event) => onMark(id, event.target.checked)}
              />
            }
          />
        ))}
      </FormGroup>
      {removed.length > 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Saving removes the recorded attendance of{" "}
          {removed.map((s) => s.name).join(", ")}.
        </Alert>
      )}
    </>
  );
}

export default function RecordAttendanceButton({
  sessionId,
  roster,
}: {
  sessionId: string;
  roster: RosterEntry[];
}) {
  const mutate = useApiMutation();
  const [open, setOpen] = useState(false);

  const handleSave = async (marks: Marks) => {
    const saved = await mutate({
      method: "PATCH",
      url: `/api/sessions/${sessionId}/attendance`,
      body: {
        students: changedMarks(roster, marks).map(({ id, present }) => ({
          studentId: id,
          present,
        })),
      },
      successMessage: "Attendance saved successfully",
    });
    if (saved) setOpen(false);
  };

  return (
    <>
      <Button variant="contained" onClick={() => setOpen(true)}>
        Record attendance
      </Button>
      <FormDialog<Marks>
        open={open}
        title="Record attendance"
        initialValues={{}}
        canSubmit={(marks) => changedMarks(roster, marks).length > 0}
        onClose={() => setOpen(false)}
        onSubmit={handleSave}
      >
        {(marks, setMarks) => (
          <AttendanceFields
            roster={roster}
            marks={marks}
            onMark={(id, present) =>
              setMarks((prev) => ({ ...prev, [id]: present }))
            }
          />
        )}
      </FormDialog>
    </>
  );
}
