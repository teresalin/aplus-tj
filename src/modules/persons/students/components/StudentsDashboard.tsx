"use client";

import { useRouter } from "next/navigation";
import React from "react";
import Button from "@mui/material/Button";
import AddIcon from "@mui/icons-material/Add";

import BaseDataGrid from "@/components/DataGrid";
import PageHeader from "@/components/layout/PageHeader";
import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { Grade } from "@/modules/grades";
import { studentStatus, type StudentSummary } from "@/modules/persons/students";
import PersonsTabs from "../../PersonsTabs";
import {
  getTogglablePersonColumns,
  personColumnVisibility,
  personColumns,
} from "../../components/personColumns";
import StudentFormFields, {
  emptyStudentFormValues,
  toStudentPayload,
  type StudentFormValues,
} from "./StudentFormFields";

const columns = personColumns<StudentSummary>(
  "/persons/students",
  studentStatus,
);

export default function StudentsDashboard({
  students,
  grades,
}: {
  students: StudentSummary[];
  grades: Grade[];
}) {
  const router = useRouter();
  const mutate = useApiMutation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false);

  const handleCreateStudent = async (values: StudentFormValues) => {
    const created = await mutate({
      method: "POST",
      url: "/api/persons/students",
      body: toStudentPayload(values),
      successMessage: "Student created successfully",
    });
    if (created) setIsCreateDialogOpen(false);
  };

  return (
    <>
      <PageHeader
        title="People"
        description="Students, their parents, and your staff."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setIsCreateDialogOpen(true)}
          >
            Add student
          </Button>
        }
      />
      <PersonsTabs />
      <BaseDataGrid
        data={students}
        columns={columns}
        onRowClick={(params) =>
          router.push(`/persons/students/${params.id}/details`)
        }
        getTogglableColumns={getTogglablePersonColumns}
        initialColumnVisibilityModel={personColumnVisibility}
      />
      <FormDialog
        open={isCreateDialogOpen}
        title="New student"
        initialValues={emptyStudentFormValues}
        onClose={() => setIsCreateDialogOpen(false)}
        onSubmit={handleCreateStudent}
      >
        {(values, setValues) => (
          <StudentFormFields
            student={values}
            setFormData={setValues}
            grades={grades}
          />
        )}
      </FormDialog>
    </>
  );
}
