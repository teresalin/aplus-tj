import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import BackButton from "@/components/BackButton";
import LinkTabs from "@/components/navigation/LinkTabs";
import { isUuid } from "@/lib/ids";

/** Back button and tab navigation shared by a staff member's detail pages. */
export default async function StaffLayout({
  params,
  children,
}: {
  params: Promise<{ staffId: string }>;
  children: ReactNode;
}) {
  const { staffId } = await params;
  if (!isUuid(staffId)) notFound();

  const base = `/persons/staffs/${staffId}`;
  const tabs = [
    { label: "Details", href: `${base}/details` },
    { label: "Classes", href: `${base}/classes` },
  ];

  return (
    <div>
      <BackButton href="/persons/staffs" label="Staff" />
      <LinkTabs tabs={tabs} ariaLabel="Staff sections" />
      {children}
    </div>
  );
}
