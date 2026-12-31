import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { formatDate } from "@/lib/dates";
import type { Assignment } from "@/modules/assignments";

/** Assignments as short rows, each led by its due date. */
export default function AssignmentList({
  assignments,
}: {
  assignments: (Pick<Assignment, "id" | "name" | "description" | "dueDate"> &
    Partial<Pick<Assignment, "class">>)[];
}) {
  if (assignments.length === 0) {
    return (
      <Typography color="text.secondary">Nothing due right now.</Typography>
    );
  }

  return (
    <Stack component="ul" spacing={2} sx={{ m: 0, p: 0, listStyle: "none" }}>
      {assignments.map((assignment) => (
        <Stack
          key={assignment.id}
          component="li"
          direction="row"
          spacing={2}
          alignItems="center"
        >
          <Box
            sx={{
              flexShrink: 0,
              width: 72,
              py: 1,
              textAlign: "center",
              borderRadius: 0.8,
              bgcolor: "action.hover",
              color: "primary.main",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            {formatDate(assignment.dueDate, "MMM D") || "No date"}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
              {assignment.name}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              noWrap={!!assignment.class}
              sx={{ overflowWrap: "anywhere" }}
            >
              {assignment.class?.name ?? assignment.description}
            </Typography>
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}
