import type { Metadata } from "next";
import SchoolIcon from "@mui/icons-material/SchoolOutlined";
import { notFound } from "next/navigation";
import Typography from "@mui/material/Typography";

import EmptyState from "@/components/EmptyState";
import LinkCard, { CardGrid } from "@/components/LinkCard";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { staffService } from "@/modules/persons/staffs/staff.service";

export const metadata: Metadata = { title: "Staff classes" };

export default async function StaffClassesPage({
  params,
}: {
  params: Promise<{ staffId: string }>;
}) {
  await requirePageAccess();
  const { staffId } = await params;
  if (!isUuid(staffId)) notFound();

  const staff = await staffService.getWithClasses(staffId);
  if (!staff) notFound();

  const classes = staff.classes.filter((cls) => cls.active);

  return classes.length === 0 ? (
    <EmptyState icon={<SchoolIcon />} title="Not teaching any classes" />
  ) : (
    <CardGrid>
      {classes.map((cls) => (
        <LinkCard key={cls.id} href={`/classes/${cls.id}`} title={cls.name}>
          <Typography variant="body2" color="text.secondary">
            {cls.grade.name}
          </Typography>
        </LinkCard>
      ))}
    </CardGrid>
  );
}
