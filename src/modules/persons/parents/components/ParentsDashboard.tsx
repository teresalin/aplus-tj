"use client";

import { useRouter } from "next/navigation";
import AddIcon from "@mui/icons-material/Add";
import Button from "@mui/material/Button";
import React from "react";

import BaseDataGrid from "@/components/DataGrid";
import PageHeader from "@/components/layout/PageHeader";
import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { ParentSummary } from "@/modules/persons/parents";
import PersonsTabs from "../../PersonsTabs";
import {
  getTogglablePersonColumns,
  personColumnVisibility,
  personColumns,
} from "../../components/personColumns";
import ParentFormFields, {
  emptyParentFormValues,
  toParentPayload,
  type ParentFormValues,
} from "./ParentFormFields";

const columns = personColumns<ParentSummary>("/persons/parents");

export default function ParentsDashboard({
  parents,
}: {
  parents: ParentSummary[];
}) {
  const router = useRouter();
  const mutate = useApiMutation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false);

  const handleCreateParent = async (values: ParentFormValues) => {
    const created = await mutate({
      method: "POST",
      url: "/api/persons/parents",
      body: toParentPayload(values),
      successMessage: "Parent created successfully",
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
            Add parent
          </Button>
        }
      />
      <PersonsTabs />
      <BaseDataGrid
        data={parents}
        columns={columns}
        onRowClick={(params) =>
          router.push(`/persons/parents/${params.id}/details`)
        }
        getTogglableColumns={getTogglablePersonColumns}
        initialColumnVisibilityModel={personColumnVisibility}
      />
      <FormDialog
        open={isCreateDialogOpen}
        title="New parent"
        initialValues={emptyParentFormValues}
        onClose={() => setIsCreateDialogOpen(false)}
        onSubmit={handleCreateParent}
      >
        {(values, setValues) => (
          <ParentFormFields parent={values} setFormData={setValues} />
        )}
      </FormDialog>
    </>
  );
}
