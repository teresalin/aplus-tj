"use client";

import Button from "@mui/material/Button";
import EditIcon from "@mui/icons-material/EditOutlined";
import React from "react";

import FormDialog from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { Parent } from "@/modules/persons/parents";
import ParentFormFields, {
  toParentFormValues,
  toParentPayload,
  type ParentFormValues,
} from "./ParentFormFields";

export default function EditParentButton({ parent }: { parent: Parent }) {
  const mutate = useApiMutation();
  const [open, setOpen] = React.useState(false);

  const handleUpdateParent = async (values: ParentFormValues) => {
    const updated = await mutate({
      method: "PATCH",
      url: `/api/persons/parents/${parent.id}`,
      body: toParentPayload(values),
      successMessage: "Parent updated successfully",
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
        title="Edit parent"
        initialValues={toParentFormValues(parent)}
        onClose={() => setOpen(false)}
        onSubmit={handleUpdateParent}
      >
        {(values, setValues) => (
          <ParentFormFields parent={values} setFormData={setValues} />
        )}
      </FormDialog>
    </>
  );
}
