import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/** Shown in place of a list or page that has nothing in it yet. */
export default function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Card sx={{ px: 3, py: 7, textAlign: "center" }}>
      <Box
        sx={{
          display: "inline-flex",
          p: 1.75,
          mb: 2,
          borderRadius: "50%",
          bgcolor: "action.hover",
          color: "primary.main",
        }}
      >
        {icon}
      </Box>
      <Typography variant="h2">{title}</Typography>
      {description && (
        <Typography
          color="text.secondary"
          sx={{ mt: 0.75, mx: "auto", maxWidth: 420 }}
        >
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
    </Card>
  );
}
