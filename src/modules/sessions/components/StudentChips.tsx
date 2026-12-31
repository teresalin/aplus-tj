"use client";

import Chip from "@mui/material/Chip";
import Link from "next/link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { SessionStudent } from "@/modules/sessions";

export default function StudentChips({
  students,
  variant,
}: {
  students: SessionStudent[];
  variant?: "outlined";
}) {
  if (students.length === 0) {
    return <Typography color="text.secondary">None</Typography>;
  }

  return (
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
      {students.map((student) => (
        <Chip
          key={student.id}
          label={student.name}
          variant={variant}
          component={Link}
          href={`/persons/students/${student.id}/details`}
          clickable
        />
      ))}
    </Stack>
  );
}
