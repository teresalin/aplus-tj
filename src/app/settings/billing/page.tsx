import type { Metadata } from "next";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";

import EmptyState from "@/components/EmptyState";
import { requirePageAccess } from "@/lib/authz";

export const metadata: Metadata = { title: "Billing settings" };

export default async function BillingSettingsPage() {
  await requirePageAccess();
  return (
    <EmptyState
      icon={<SettingsIcon />}
      title="No billing settings yet"
      description="Billing settings will show here once there is something to configure."
    />
  );
}
