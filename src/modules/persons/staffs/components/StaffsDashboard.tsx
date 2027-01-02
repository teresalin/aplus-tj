"use client";

import { useRouter } from "next/navigation";
import AddIcon from "@mui/icons-material/Add";
import Button from "@mui/material/Button";
import React from "react";

import BaseDataGrid from "@/components/DataGrid";
import PageHeader from "@/components/layout/PageHeader";
import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { staffStatus, type StaffSummary } from "@/modules/persons/staffs";
import type { Role } from "@/modules/roles";
import PersonsTabs from "../../PersonsTabs";
import {
  getTogglablePersonColumns,
  personColumnVisibility,
  personColumns,
} from "../../components/personColumns";
import StaffFormFields, {
  emptyStaffFormValues,
  toStaffPayload,
  type StaffFormValues,
} from "./StaffFormFields";

const columns = personColumns<StaffSummary>("/persons/staffs", staffStatus);

export default function StaffsDashboard({
  staffs,
  roles,
}: {
  staffs: StaffSummary[];
  roles: Role[];
}) {
  const router = useRouter();
  const mutate = useApiMutation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false);

  const handleCreateStaff = async (values: StaffFormValues) => {
    const created = await mutate({
      method: "POST",
      url: "/api/persons/staffs",
      body: toStaffPayload(values),
      successMessage: "Staff created successfully",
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
            Add staff member
          </Button>
        }
      />
      <PersonsTabs />
      <BaseDataGrid
        data={staffs}
        columns={columns}
        onRowClick={(params) =>
          router.push(`/persons/staffs/${params.id}/details`)
        }
        getTogglableColumns={getTogglablePersonColumns}
        initialColumnVisibilityModel={personColumnVisibility}
      />
      <FormDialog
        open={isCreateDialogOpen}
        title="New staff member"
        initialValues={emptyStaffFormValues}
        onClose={() => setIsCreateDialogOpen(false)}
        onSubmit={handleCreateStaff}
      >
        {(values, setValues) => (
          <StaffFormFields
            staff={values}
            setFormData={setValues}
            roles={roles}
          />
        )}
      </FormDialog>
    </>
  );
}
