"use client";

import Button from "@mui/material/Button";
import EditIcon from "@mui/icons-material/EditOutlined";
import React from "react";

import FormDialog, { closeIfCurrent } from "@/components/FormDialog";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { Parent } from "@/modules/persons/parents";
import ParentFormFields, {
  toParentFormValues,
  toParentChanges,
  type ParentFormValues,
} from "./ParentFormFields";

export default function EditParentButton({ parent }: { parent: Parent }) {
  const mutate = useApiMutation();
  // The parent as it was when the dialog opened; each opening is its own object.
  const [opening, setOpening] = React.useState<{ parent: Parent } | null>(null);

  const handleUpdateParent = async (values: ParentFormValues) => {
    if (!opening) return;
    const updated = await mutate({
      method: "PATCH",
      url: `/api/persons/parents/${parent.id}`,
      body: toParentChanges(opening.parent, values),
      successMessage: "Parent updated successfully",
    });
    if (updated) setOpening((current) => closeIfCurrent(current, opening));
  };

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<EditIcon />}
        onClick={() => setOpening({ parent })}
      >
        Edit
      </Button>
      <FormDialog
        open={opening !== null}
        title="Edit parent"
        initialValues={toParentFormValues(parent)}
        onClose={() => setOpening(null)}
        onSubmit={handleUpdateParent}
      >
        {(values, setValues) => (
          <ParentFormFields parent={values} setFormData={setValues} />
        )}
      </FormDialog>
    </>
  );
}
