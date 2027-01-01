"use client";

import Button from "@mui/material/Button";
import EditIcon from "@mui/icons-material/EditOutlined";
import React from "react";

import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { Grade } from "@/modules/grades";
import type { Student } from "@/modules/persons/students";
import ActiveSwitch from "../../components/ActiveSwitch";
import StudentFormFields, {
  toStudentFormValues,
  toStudentPayload,
  type StudentFormValues,
} from "./StudentFormFields";

export default function EditStudentButton({
  student,
  grades,
}: {
  student: Student;
  grades: Grade[];
}) {
  const mutate = useApiMutation();
  const [open, setOpen] = React.useState(false);

  const handleUpdateStudent = async (values: StudentFormValues) => {
    const updated = await mutate({
      method: "PATCH",
      url: `/api/persons/students/${student.id}`,
      body: toStudentPayload(values),
      successMessage: "Student updated successfully",
    });
    if (updated) setOpen(false);
  };

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<EditIcon />}
        onClick={() => setOpen(true)}
      >
        Edit
      </Button>
      <FormDialog
        open={open}
        title="Edit student"
        initialValues={toStudentFormValues(student)}
        onClose={() => setOpen(false)}
        onSubmit={handleUpdateStudent}
      >
        {(values, setValues) => (
          <>
            <StudentFormFields
              student={values}
              setFormData={setValues}
              grades={grades}
            />
            <ActiveSwitch
              active={values.active}
              onChange={(active) => setValues((prev) => ({ ...prev, active }))}
              helperText="Becoming inactive doesn't end enrollments. Set a last day for each class on the Classes tab."
            />
          </>
        )}
      </FormDialog>
    </>
  );
}
