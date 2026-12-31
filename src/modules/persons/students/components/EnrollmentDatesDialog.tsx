"use client";

import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs, { type Dayjs } from "dayjs";
import Typography from "@mui/material/Typography";

import FormSection, { fullRowSx } from "@/components/FormSection";
import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import {
  fromPickerDate,
  isCompletePickerDate,
  toPickerDate,
} from "@/lib/dates";
import type { StudentEnrollment } from "@/modules/persons/students";

export interface EnrollmentDatesValues {
  startDate: Dayjs | null;
  endDate: Dayjs | null;
}

/** Unenrolling suggests today as the last day, or the first day if that is later. */
export function toEnrollmentDatesValues(
  enrollment: Pick<StudentEnrollment, "startDate" | "endDate">,
  unenrolling: boolean,
): EnrollmentDatesValues {
  const startDate = toPickerDate(enrollment.startDate);
  const today = dayjs().startOf("day");
  return {
    startDate,
    endDate: unenrolling
      ? startDate?.isAfter(today)
        ? startDate
        : today
      : toPickerDate(enrollment.endDate),
  };
}

export function lastDayHelp(
  { startDate, endDate }: EnrollmentDatesValues,
  unenrolling: boolean,
): string {
  if (endDate?.isBefore(startDate, "day")) {
    return "The last day can't be before the first.";
  }
  return unenrolling
    ? "The student stays on the class list through this day."
    : "Leave blank while the student is still enrolled.";
}

/** Pickers can hold partial input or dates in the wrong order. */
export function hasValidDates(
  { startDate, endDate }: EnrollmentDatesValues,
  unenrolling: boolean,
): boolean {
  if (!isCompletePickerDate(startDate)) return false;
  if (!endDate) return !unenrolling;
  return isCompletePickerDate(endDate) && !endDate.isBefore(startDate, "day");
}

interface EnrollmentDatesDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  enrollment: StudentEnrollment;
  /** Whether the dialog ends the enrollment, rather than correcting its dates. */
  unenrolling: boolean;
}

export default function EnrollmentDatesDialog({
  open,
  onClose,
  onSaved,
  enrollment,
  unenrolling,
}: EnrollmentDatesDialogProps) {
  const mutate = useApiMutation();

  const handleSave = async (values: EnrollmentDatesValues) => {
    const saved = await mutate({
      method: "PUT",
      url: `/api/persons/students/${enrollment.studentId}/enrollments/${enrollment.id}`,
      body: {
        startDate: fromPickerDate(values.startDate),
        endDate: fromPickerDate(values.endDate),
      },
      successMessage: unenrolling
        ? "Student unenrolled successfully"
        : "Enrollment updated successfully",
    });
    if (saved) onSaved();
  };

  return (
    <FormDialog
      open={open}
      title={`${unenrolling ? "Unenroll from" : "Edit enrollment in"} ${enrollment.class.name}`}
      initialValues={toEnrollmentDatesValues(enrollment, unenrolling)}
      canSubmit={(values) => hasValidDates(values, unenrolling)}
      onClose={onClose}
      onSubmit={handleSave}
    >
      {(values, setValues) => (
        <FormSection>
          {!unenrolling && (
            <DatePicker
              label="First day"
              format="YYYY-MM-DD"
              value={values.startDate}
              onChange={(date) =>
                setValues((prev) => ({ ...prev, startDate: date }))
              }
              slotProps={{ textField: { required: true } }}
            />
          )}
          <DatePicker
            label="Last day"
            format="YYYY-MM-DD"
            value={values.endDate}
            minDate={values.startDate?.isValid() ? values.startDate : undefined}
            onChange={(date) =>
              setValues((prev) => ({ ...prev, endDate: date }))
            }
            slotProps={{
              field: { clearable: !unenrolling },
              textField: {
                required: unenrolling,
                helperText: lastDayHelp(values, unenrolling),
              },
              // On phones the field has no clear button of its own.
              ...(!unenrolling && {
                actionBar: ({ wrapperVariant }) => ({
                  actions:
                    wrapperVariant === "mobile"
                      ? ["clear", "cancel", "accept"]
                      : [],
                }),
              }),
            }}
          />
          <Typography variant="body2" color="text.secondary" sx={fullRowSx}>
            The student won&apos;t be counted absent from sessions outside these
            dates. Dates that leave out a session they attended can&apos;t be
            saved.
          </Typography>
        </FormSection>
      )}
    </FormDialog>
  );
}
