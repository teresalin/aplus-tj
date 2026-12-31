"use client";

import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import type { Dayjs } from "dayjs";
import { MenuItem, TextField } from "@mui/material";

import FormSection from "@/components/FormSection";
import FormDialog from "@/components/FormDialog";
import type { ClassOption } from "@/modules/classes";

export interface ClassEnrollmentValues {
  classId: string;
  startDate: Dayjs | null;
}

const emptyEnrollment: ClassEnrollmentValues = { classId: "", startDate: null };

export interface IClassEnrollmentDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: ClassEnrollmentValues) => Promise<void>;
  classes: ClassOption[];
}

export default function ClassEnrollmentDialog({
  open,
  onClose,
  onSubmit,
  classes,
}: IClassEnrollmentDialogProps) {
  // TODO take current classes out of the dropdown
  return (
    <FormDialog
      open={open}
      title="Enroll in class"
      initialValues={emptyEnrollment}
      onClose={onClose}
      onSubmit={onSubmit}
    >
      {(values, setValues) => (
        <FormSection>
          <TextField
            select
            required
            id="classId"
            name="classId"
            label="Class"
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
            label="Start date"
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
