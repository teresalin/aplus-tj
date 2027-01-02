"use client";

import { useEffect, useRef, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import NextLink from "next/link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import ConfirmDialog from "@/components/ConfirmDialog";
import FormDialog, { closeIfCurrent } from "@/components/FormDialog";
import FormSection from "@/components/FormSection";
import Section from "@/components/Section";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type {
  FamilyLink,
  PersonOption,
} from "@/modules/persons/student-parents";
import LinkDialog from "./LinkDialog";
import LinkFields, { type LinkValues } from "./LinkFields";

/** The dialog being shown; editing and removing carry the link they act on. */
type DialogState =
  | { type: "link" }
  | { type: "edit" | "remove"; link: FamilyLink };

interface Props {
  /** Whom the section lists: a student's parents, or a parent's students. */
  listing: "parent" | "student";
  /** The student or parent whose page this is. */
  personId: string;
  links: FamilyLink[];
  /** Everyone who could be linked, or `null` for staff who can't change links. */
  options: PersonOption[] | null;
}

/** Request body for an update: only what changed, so it can't undo someone else's edit. */
export function toLinkChanges(
  link: FamilyLink,
  { relationship, billingContact }: LinkValues,
) {
  return {
    ...(relationship !== link.relationship && { relationship }),
    ...(billingContact !== link.billingContact && { billingContact }),
  };
}

export default function FamilyLinksSection({
  listing,
  personId,
  links,
  options,
}: Props) {
  const mutate = useApiMutation();
  // `dialog` outlives `openDialog` so a closing dialog keeps its content while
  // it animates out.
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [openDialog, setOpenDialog] = useState<DialogState | null>(null);
  const open = openDialog !== null;
  const showDialog = (next: DialogState) => {
    setDialog(next);
    setOpenDialog(next);
  };
  const closeDialog = () =>
    setOpenDialog((current) => closeIfCurrent(current, dialog));

  // Removing a link removes the button that the closing dialog would return the
  // keyboard focus to, so it goes to the link button instead.
  const linkButton = useRef<HTMLButtonElement>(null);
  const openerRemovedBy = useRef<DialogState | null>(null);
  useEffect(() => {
    if (!dialog || openDialog || openerRemovedBy.current !== dialog) return;
    openerRemovedBy.current = null;
    linkButton.current?.focus({ preventScroll: true });
  }, [dialog, openDialog]);

  const urlOf = ({ person }: FamilyLink) =>
    listing === "parent"
      ? `/api/persons/students/${personId}/parents/${person.id}`
      : `/api/persons/students/${person.id}/parents/${personId}`;

  const handleEdit = async (link: FamilyLink, values: LinkValues) => {
    const updated = await mutate({
      method: "PATCH",
      url: urlOf(link),
      body: toLinkChanges(link, values),
      successMessage: "Link updated successfully",
    });
    if (updated) closeDialog();
  };

  const handleRemove = async (link: FamilyLink) => {
    const removed = await mutate({
      method: "DELETE",
      url: urlOf(link),
      successMessage: "Link removed successfully",
    });
    if (!removed) return;
    openerRemovedBy.current = dialog;
    closeDialog();
  };

  const linkedIds = new Set(links.map(({ person }) => person.id));
  const hasBillingContact = links.some((link) => link.billingContact);

  return (
    <Section
      title={listing === "parent" ? "Parents" : "Students"}
      action={
        options && (
          <Button
            ref={linkButton}
            startIcon={<AddIcon />}
            onClick={() => showDialog({ type: "link" })}
          >
            {listing === "parent" ? "Link parent" : "Link student"}
          </Button>
        )
      }
    >
      {links.length === 0 ? (
        <Typography>No {listing}s linked.</Typography>
      ) : (
        <Stack component="ul" spacing={2} sx={{ m: 0, p: 0 }}>
          {links.map((link) => (
            <Stack
              key={link.id}
              component="li"
              direction="row"
              flexWrap="wrap"
              alignItems="center"
              justifyContent="space-between"
              useFlexGap
              gap={1}
            >
              <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <Stack
                  direction="row"
                  flexWrap="wrap"
                  alignItems="center"
                  useFlexGap
                  gap={1}
                >
                  <Link
                    component={NextLink}
                    href={`/persons/${listing}s/${link.person.id}/details`}
                    sx={{ fontWeight: 600 }}
                  >
                    {link.person.name}
                  </Link>
                  {link.billingContact && (
                    <Chip label="Billing contact" size="small" />
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {[
                    `Relationship to student: ${link.relationship}`,
                    link.person.phone,
                    link.person.email,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Typography>
              </Box>
              {options && (
                <Box sx={{ flexShrink: 0 }}>
                  <Button
                    aria-label={`Edit link to ${link.person.name}`}
                    onClick={() => showDialog({ type: "edit", link })}
                  >
                    Edit
                  </Button>
                  <Button
                    color="error"
                    aria-label={`Remove link to ${link.person.name}`}
                    onClick={() => showDialog({ type: "remove", link })}
                  >
                    Remove
                  </Button>
                </Box>
              )}
            </Stack>
          ))}
        </Stack>
      )}
      {listing === "parent" && links.length > 0 && !hasBillingContact && (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          No parent is marked as the billing contact.
        </Typography>
      )}
      {options && dialog?.type === "link" && (
        <LinkDialog
          open={open}
          onClose={closeDialog}
          adding={listing}
          personId={personId}
          options={options.filter((person) => !linkedIds.has(person.id))}
          suggestBillingContact={listing === "parent" && !hasBillingContact}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog<LinkValues>
          key={dialog.link.id}
          open={open}
          title={`Edit link to ${dialog.link.person.name}`}
          initialValues={dialog.link}
          onClose={closeDialog}
          onSubmit={(values) => handleEdit(dialog.link, values)}
        >
          {(values, setValues) => (
            <FormSection>
              <LinkFields
                values={values}
                onChange={(changes) =>
                  setValues((prev) => ({ ...prev, ...changes }))
                }
              />
            </FormSection>
          )}
        </FormDialog>
      )}
      {dialog?.type === "remove" && (
        <ConfirmDialog
          open={open}
          title="Remove link"
          message={`Remove the link to ${dialog.link.person.name}? Both the student and the parent stay.${
            dialog.link.billingContact
              ? " The student will have no billing contact until you mark another parent."
              : ""
          }`}
          confirmLabel="Remove"
          onClose={closeDialog}
          onConfirm={() => handleRemove(dialog.link)}
        />
      )}
    </Section>
  );
}
