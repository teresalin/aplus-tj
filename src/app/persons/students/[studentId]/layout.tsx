import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import BackButton from "@/components/BackButton";
import LinkTabs from "@/components/navigation/LinkTabs";
import { isUuid } from "@/lib/ids";

/** Back button and tab navigation shared by a student's detail pages. */
export default async function StudentLayout({
  params,
  children,
}: {
  params: Promise<{ studentId: string }>;
  children: ReactNode;
}) {
  const { studentId } = await params;
  if (!isUuid(studentId)) notFound();

  const base = `/persons/students/${studentId}`;
  const tabs = [
    { label: "Details", href: `${base}/details` },
    { label: "Classes", href: `${base}/classes` },
    { label: "Billing", href: `${base}/billing` },
  ];

  return (
    <div>
      <BackButton href="/persons/students" label="Students" />
      <LinkTabs tabs={tabs} ariaLabel="Students sections" />
      {children}
    </div>
  );
}
