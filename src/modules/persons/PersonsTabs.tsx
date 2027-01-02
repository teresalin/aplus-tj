import { useTranslations } from "next-intl";

import LinkTabs from "@/components/navigation/LinkTabs";

/** Navigation between the students, parents, and staff lists. */
export default function PersonsTabs() {
  const t = useTranslations("Navigation");
  const tabs = [
    { label: t("students"), href: "/persons/students" },
    { label: t("parents"), href: "/persons/parents" },
    { label: t("staff"), href: "/persons/staffs" },
  ];

  return <LinkTabs tabs={tabs} ariaLabel={t("people")} />;
}
