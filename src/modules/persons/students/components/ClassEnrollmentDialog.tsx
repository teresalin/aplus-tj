"use client";

import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs, { type Dayjs } from "dayjs";
import { MenuItem, TextField } from "@mui/material";

import FormSection from "@/components/FormSection";
import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { fromPickerDate, isCompletePickerDate } from "@/lib/dates";
import type { ClassOption } from "@/modules/classes";

interface ClassEnrollmentValues {
  classId: string;
  startDate: Dayjs | null;
}

interface ClassEnrollmentDialogProps {
  open: boolean;
  onClose: () => void;
  studentId: string;
  /** The classes the student can join. */
  classes: ClassOption[];
}

export default function ClassEnrollmentDialog({
  open,
  onClose,
  studentId,
  classes,
}: ClassEnrollmentDialogProps) {
  const mutate = useApiMutation();

  const handleEnroll = async (values: ClassEnrollmentValues) => {
    const enrolled = await mutate({
      method: "POST",
      url: `/api/persons/students/${studentId}/enrollments`,
      body: {
        classId: values.classId,
        startDate: fromPickerDate(values.startDate),
      },
      successMessage: "Student enrolled successfully",
    });
    if (enrolled) onClose();
  };

  return (
    <FormDialog<ClassEnrollmentValues>
      open={open}
      title="Enroll in class"
      initialValues={{ classId: "", startDate: dayjs() }}
      canSubmit={(values) => isCompletePickerDate(values.startDate)}
      onClose={onClose}
      onSubmit={handleEnroll}
    >
      {(values, setValues) => (
        <FormSection>
          <TextField
            select
            required
            id="classId"
            name="classId"
            label="Class"
            helperText={
              classes.length === 0 && "There are no other classes to enroll in."
            }
            value={values.classId}
            onChange={(e) =>
              setValues((prev) => ({ ...prev, classId: e.target.value }))
            }
          >
            {classes.map((cls) => (
              <MenuItem key={cls.id} value={cls.id}>
                {cls.name}
              </MenuItem>
            ))}
          </TextField>
          <DatePicker
            label="First day"
            format="YYYY-MM-DD"
            value={values.startDate}
            onChange={(date) =>
              setValues((prev) => ({ ...prev, startDate: date }))
            }
            slotProps={{ textField: { required: true } }}
          />
        </FormSection>
      )}
    </FormDialog>
  );
}
