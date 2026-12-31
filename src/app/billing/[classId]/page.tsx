import type { Metadata } from "next";
import PaymentsIcon from "@mui/icons-material/PaymentsOutlined";
import { notFound } from "next/navigation";

import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/authz";
import { isUuid } from "@/lib/ids";
import { classService } from "@/modules/classes/class.service";

export const metadata: Metadata = { title: "Billing" };

export default async function ClassBillingPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  await requirePageAccess();
  const { classId } = await params;
  if (!isUuid(classId)) notFound();

  const classDetail = await classService.getById(classId);
  if (!classDetail) notFound();

  return (
    <>
      <PageHeader
        title={classDetail.name}
        description="Class billing"
        back={{ href: "/billing", label: "Billing" }}
      />
      {/* TODO: billing records per class have not been implemented yet. */}
      <EmptyState
        icon={<PaymentsIcon />}
        title="Billing isn't available yet"
        description="Records for this class will show here once billing is ready."
      />
    </>
  );
}
