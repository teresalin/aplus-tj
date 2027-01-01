"use client";

import Chip from "@mui/material/Chip";
import { alpha } from "@mui/material/styles";

type Tone = "success" | "warning" | "error" | "info";

const toneByStatus = {
  Active: "success",
  Inactive: "error",
  Present: "success",
  Absent: "error",
  "Not taken": "info",
  Scheduled: "info",
  Cancelled: "warning",
} as const satisfies Record<string, Tone>;

/** A status word on a tint of its colour. */
export default function StatusChip({
  status,
}: {
  status: keyof typeof toneByStatus;
}) {
  const tone = toneByStatus[status];
  return (
    <Chip
      label={status}
      size="small"
      sx={(theme) => ({
        fontWeight: 600,
        color: theme.palette[tone].main,
        bgcolor: alpha(theme.palette[tone].main, 0.12),
      })}
    />
  );
}
