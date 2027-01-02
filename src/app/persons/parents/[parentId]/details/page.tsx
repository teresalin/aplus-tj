import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import BackButton from "@/components/BackButton";
import Section from "@/components/Section";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { PersonHeader } from "@/modules/persons/components/PersonDetails";
import { EditParentButton } from "@/modules/persons/parents/components";
import { parentService } from "@/modules/persons/parents/parent.service";

export const metadata: Metadata = { title: "Parent" };

export default async function ParentDetailsPage({
  params,
}: {
  params: Promise<{ parentId: string }>;
}) {
  const { user } = await requirePageAccess();
  const { parentId } = await params;
  if (!isUuid(parentId)) notFound();

  const parent = await parentService.getById(parentId);
  if (!parent) notFound();

  return (
    <div>
      <BackButton href="/persons/parents" label="Parents" />
      <Stack spacing={2}>
        <PersonHeader
          person={parent.person}
          status={null}
          subtitle={parent.person.preferredName}
          action={user.role === "admin" && <EditParentButton parent={parent} />}
        />
        <Section title="Notes">
          <Typography sx={{ whiteSpace: "pre-line" }}>
            {parent.person.notes || "No notes."}
          </Typography>
        </Section>
      </Stack>
    </div>
  );
}
