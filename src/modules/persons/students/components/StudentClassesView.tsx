"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Button, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SchoolIcon from "@mui/icons-material/SchoolOutlined";

import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import RenderMenu from "@/components/grid/RenderMenu";
import Section, { DetailList } from "@/components/Section";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { formatDate } from "@/lib/dates";
import type { ClassOption } from "@/modules/classes";
import type { StudentEnrollment } from "@/modules/persons/students";
import ClassEnrollmentDialog from "./ClassEnrollmentDialog";
import EnrollmentDatesDialog from "./EnrollmentDatesDialog";

/** The dialog being shown; all but enrolling carry the enrollment they act on. */
type DialogState =
  | { type: "enroll" }
  | { type: "unenroll" | "edit" | "delete"; enrollment: StudentEnrollment };

/**
 * The dialog left open once `finished` is done. A request can finish after its
 * dialog was cancelled and another one opened, which then stays open.
 */
export function closeIfCurrent<T>(current: T | null, finished: T | null) {
  return current === finished ? null : current;
}

interface Props {
  studentId: string;
  enrollments: StudentEnrollment[];
  classes: ClassOption[];
}

export default function StudentClassesView({
  studentId,
  enrollments,
  classes,
}: Props) {
  const mutate = useApiMutation();
  // `dialog` outlives `openDialog` so a closing dialog keeps its content while
  // it animates out.
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [openDialog, setOpenDialog] = useState<DialogState | null>(null);
  const open = openDialog !== null;
  const showDialog = (next: DialogState) => {
    setDialog(next);
    setOpenDialog(next);
  };
  const closeDialog = () =>
    setOpenDialog((current) => closeIfCurrent(current, dialog));

  // Unenrolling and deleting remove the button that a closing dialog would
  // return the keyboard focus to, so it goes to the enroll button instead.
  const enrollButton = useRef<HTMLButtonElement>(null);
  const openerRemovedBy = useRef<DialogState | null>(null);
  useEffect(() => {
    if (!dialog || openDialog || openerRemovedBy.current !== dialog) return;
    openerRemovedBy.current = null;
    enrollButton.current?.focus({ preventScroll: true });
  }, [dialog, openDialog]);
  const closeAfterRemoval = () => {
    openerRemovedBy.current = dialog;
    closeDialog();
  };

  const openClassIds = new Set(
    enrollments.filter((e) => !e.endDate).map((e) => e.class.id),
  );

  const handleDelete = async (enrollment: StudentEnrollment) => {
    const deleted = await mutate({
      method: "DELETE",
      url: `/api/persons/students/${studentId}/enrollments/${enrollment.id}`,
      successMessage: "Enrollment deleted successfully",
    });
    if (deleted) closeAfterRemoval();
  };

  return (
    <>
      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
        <Button
          ref={enrollButton}
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => showDialog({ type: "enroll" })}
        >
          Enroll in class
        </Button>
      </Box>
      {enrollments.length === 0 ? (
        <EmptyState icon={<SchoolIcon />} title="Not enrolled in any classes" />
      ) : (
        <Stack spacing={2}>
          {enrollments.map((enrollment) => (
            <Section
              key={enrollment.id}
              title={enrollment.class.name}
              action={
                <Stack direction="row" alignItems="center" spacing={1}>
                  {!enrollment.endDate && (
                    <Button
                      color="warning"
                      onClick={() =>
                        showDialog({ type: "unenroll", enrollment })
                      }
                    >
                      Unenroll
                    </Button>
                  )}
                  <RenderMenu
                    onEditClick={() => showDialog({ type: "edit", enrollment })}
                    onDeleteClick={() =>
                      showDialog({ type: "delete", enrollment })
                    }
                  />
                </Stack>
              }
            >
              <DetailList
                items={[
                  {
                    label: "First day",
                    value: formatDate(enrollment.startDate),
                  },
                  { label: "Last day", value: formatDate(enrollment.endDate) },
                ]}
              />
            </Section>
          ))}
        </Stack>
      )}
      {dialog?.type === "enroll" && (
        <ClassEnrollmentDialog
          open={open}
          onClose={closeDialog}
          studentId={studentId}
          classes={classes.filter((cls) => !openClassIds.has(cls.id))}
        />
      )}
      {(dialog?.type === "unenroll" || dialog?.type === "edit") && (
        <EnrollmentDatesDialog
          key={`${dialog.type}-${dialog.enrollment.id}`}
          open={open}
          onClose={closeDialog}
          onSaved={dialog.type === "edit" ? closeDialog : closeAfterRemoval}
          enrollment={dialog.enrollment}
          unenrolling={dialog.type === "unenroll"}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          open={open}
          title="Delete enrollment"
          message={`Permanently delete this enrollment in ${dialog.enrollment.class.name}? Only delete an enrollment made by mistake; you cannot undo this. If the student is leaving the class, set a last day instead.`}
          confirmLabel="Delete"
          onClose={closeDialog}
          onConfirm={() => handleDelete(dialog.enrollment)}
        />
      )}
    </>
  );
}
