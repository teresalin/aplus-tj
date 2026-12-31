"use client";

import { DatePicker } from "@mui/x-date-pickers";
import type { Dayjs } from "dayjs";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import FormSection, { fullRowSx } from "@/components/FormSection";
import { fromPickerDate, toPickerDate } from "@/lib/dates";
import type { Assignment } from "@/modules/assignments";
import type { ClassOption } from "@/modules/classes";

export interface AssignmentFormValues {
  name: string;
  classId: string;
  description: string;
  dueDate: Dayjs | null;
}

export const emptyAssignmentFormValues: AssignmentFormValues = {
  name: "",
  classId: "",
  description: "",
  dueDate: null,
};

export function toAssignmentFormValues(
  assignment: Assignment,
): AssignmentFormValues {
  return {
    name: assignment.name,
    classId: assignment.class?.id ?? "",
    description: assignment.description ?? "",
    dueDate: toPickerDate(assignment.dueDate),
  };
}

/** Request body for creating or updating an assignment. */
export function toAssignmentPayload(values: AssignmentFormValues) {
  return { ...values, dueDate: fromPickerDate(values.dueDate) };
}

export interface IAssignmentFormFieldsProps {
  assignment: AssignmentFormValues;
  setFormData: React.Dispatch<React.SetStateAction<AssignmentFormValues>>;
  classes: ClassOption[];
}

const AssignmentFormFields = ({
  assignment,
  setFormData,
  classes,
}: IAssignmentFormFieldsProps) => {
  const { name, dueDate, description, classId } = assignment;

  const handleInputChange = <K extends keyof AssignmentFormValues>(
    field: K,
    value: AssignmentFormValues[K],
  ) => {
    setFormData((prevData) => ({
      ...prevData,
      [field]: value,
    }));
  };

  return (
    <FormSection>
      <TextField
        required
        sx={fullRowSx}
        id="name"
        name="name"
        label="Assignment name"
        value={name}
        onChange={(e) => handleInputChange("name", e.target.value)}
      />
      <TextField
        select
        required
        id="class"
        name="class"
        label="Class"
        value={classId}
        onChange={(e) => handleInputChange("classId", e.target.value)}
      >
        {classes.map((item) => (
          <MenuItem key={item.id} value={item.id}>
            {item.name}
          </MenuItem>
        ))}
      </TextField>
      <DatePicker
        label="Due date"
        format="YYYY-MM-DD"
        value={dueDate}
        onChange={(date) => handleInputChange("dueDate", date)}
        slotProps={{ textField: { required: true } }}
      />
      <TextField
        multiline
        minRows={2}
        maxRows={4}
        sx={fullRowSx}
        id="description"
        name="description"
        label="Description"
        value={description}
        onChange={(e) => handleInputChange("description", e.target.value)}
      />
    </FormSection>
  );
};

export default AssignmentFormFields;
