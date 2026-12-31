import type { ReactNode } from "react";

import PageHeader from "@/components/layout/PageHeader";
import LinkTabs from "@/components/navigation/LinkTabs";

const settingsTabs = [
  { label: "General", href: "/settings/general" },
  { label: "Classes", href: "/settings/classes" },
  { label: "Billing", href: "/settings/billing" },
];

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader title="Settings" />
      <LinkTabs tabs={settingsTabs} ariaLabel="Settings sections" />
      {children}
    </>
  );
}
