import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import Section, { DetailList } from "@/components/Section";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { formatDate } from "@/lib/dates";
import { PersonHeader } from "@/modules/persons/components/PersonDetails";
import { EditStaffButton } from "@/modules/persons/staffs/components";
import { staffStatus } from "@/modules/persons/staffs";
import { staffService } from "@/modules/persons/staffs/staff.service";
import { roleService } from "@/modules/roles/role.service";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffDetailsPage({
  params,
}: {
  params: Promise<{ staffId: string }>;
}) {
  await requirePageAccess();
  const { staffId } = await params;
  if (!isUuid(staffId)) notFound();

  const [staff, roles] = await Promise.all([
    staffService.getById(staffId),
    roleService.getAll(),
  ]);
  if (!staff) notFound();

  return (
    <Stack spacing={2}>
      <PersonHeader
        person={staff.person}
        status={staffStatus(staff)}
        subtitle={staff.role.name}
        action={<EditStaffButton staff={staff} roles={roles} />}
      />
      <Section title="Employment">
        <DetailList
          items={[
            { label: "Joined", value: formatDate(staff.hireDate) },
            { label: "Left", value: formatDate(staff.leaveDate) },
          ]}
        />
      </Section>
      <Section title="Notes">
        <Typography sx={{ whiteSpace: "pre-line" }}>
          {staff.person.notes || "No notes."}
        </Typography>
      </Section>
    </Stack>
  );
}
