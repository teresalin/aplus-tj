import type { Metadata } from "next";
import Button from "@mui/material/Button";
import PageIcon from "@mui/icons-material/PaymentsOutlined";
import Link from "next/link";

import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/layout/PageHeader";
import LinkCard, { CardGrid } from "@/components/LinkCard";
import { requirePageAccess } from "@/lib/authz";
import { classService } from "@/modules/classes/class.service";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  await requirePageAccess();
  const classes = await classService.getOptions();

  return (
    <>
      <PageHeader
        title="Billing"
        description="Choose a class to see its billing."
      />
      {classes.length === 0 ? (
        <EmptyState
          icon={<PageIcon />}
          title="No classes yet"
          description="Add a class first, then come back here."
          action={
            <Button component={Link} href="/classes" variant="outlined">
              Go to classes
            </Button>
          }
        />
      ) : (
        <CardGrid>
          {classes.map((row) => (
            <LinkCard
              key={row.id}
              href={`/billing/${row.id}`}
              title={row.name}
            />
          ))}
        </CardGrid>
      )}
    </>
  );
}
