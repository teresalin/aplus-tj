import type { Metadata } from "next";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";

import EmptyState from "@/components/EmptyState";
import { requirePageAccess } from "@/lib/authz";

export const metadata: Metadata = { title: "Class settings" };

export default async function ClassesSettingsPage() {
  await requirePageAccess();
  return (
    <EmptyState
      icon={<SettingsIcon />}
      title="No class settings yet"
      description="Class settings will show here once there is something to configure."
    />
  );
}
