import type { Metadata } from "next";
import Button from "@mui/material/Button";
import PageIcon from "@mui/icons-material/EventAvailableOutlined";

import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/layout/PageHeader";
import ClientLink from "@/components/navigation/ClientLink";
import LinkCard, { CardGrid } from "@/components/LinkCard";
import { requirePageAccess } from "@/lib/authz";
import { classService } from "@/modules/classes/class.service";

export const metadata: Metadata = { title: "Attendance" };

export default async function AttendancePage() {
  await requirePageAccess();
  const classes = await classService.getOptions();

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Choose a class to see its attendance, week by week."
      />
      {classes.length === 0 ? (
        <EmptyState
          icon={<PageIcon />}
          title="No classes yet"
          description="Add a class first, then come back here."
          action={
            <Button component={ClientLink} href="/classes" variant="outlined">
              Go to classes
            </Button>
          }
        />
      ) : (
        <CardGrid>
          {classes.map((row) => (
            <LinkCard
              key={row.id}
              href={`/attendance/${row.id}`}
              title={row.name}
            />
          ))}
        </CardGrid>
      )}
    </>
  );
}
