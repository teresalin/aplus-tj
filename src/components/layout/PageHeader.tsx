import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import BackButton from "@/components/BackButton";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Buttons for the page's main actions. */
  actions?: ReactNode;
  back?: { href: string; label: string };
}

/** The title block at the top of every page. */
export default function PageHeader({
  title,
  description,
  actions,
  back,
}: PageHeaderProps) {
  return (
    <Box sx={{ mb: 3 }}>
      {back && <BackButton {...back} />}
      <Stack
        direction="row"
        useFlexGap
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h1">{title}</Typography>
          {description && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
            </Typography>
          )}
        </Box>
        {actions}
      </Stack>
    </Box>
  );
}
