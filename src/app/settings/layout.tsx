import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import PageHeader from "@/components/layout/PageHeader";
import LinkTabs from "@/components/navigation/LinkTabs";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("Navigation");
  const tabs = [
    { label: t("general"), href: "/settings/general" },
    { label: t("classes"), href: "/settings/classes" },
    { label: t("billing"), href: "/settings/billing" },
  ];

  return (
    <>
      <PageHeader title={t("settings")} />
      <LinkTabs tabs={tabs} ariaLabel={t("settingsSections")} />
      {children}
    </>
  );
}
