import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";

import ClientLink from "@/components/navigation/ClientLink";

export default function NotFound() {
  const t = useTranslations("NotFound");

  return (
    <Stack spacing={2} alignItems="flex-start">
      <Typography variant="h1">{t("title")}</Typography>
      <Typography color="text.secondary">{t("description")}</Typography>
      <Button component={ClientLink} href="/dashboard" variant="contained">
        {t("goToDashboard")}
      </Button>
    </Stack>
  );
}
