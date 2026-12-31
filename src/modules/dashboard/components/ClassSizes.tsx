import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { ClassListItem } from "@/modules/classes";
import { formatClassSize } from "@/modules/classes/format";

/** How full each class is. */
export default function ClassSizes({
  classes,
}: {
  classes: Pick<ClassListItem, "id" | "name" | "capacity" | "_count">[];
}) {
  if (classes.length === 0) {
    return <Typography color="text.secondary">No classes yet.</Typography>;
  }

  return (
    <Stack spacing={2}>
      {classes.map(({ id, name, capacity, _count }) => {
        const enrolled = _count.classStudents;
        const size = formatClassSize(enrolled, capacity);
        return (
          <Box key={id}>
            <Stack
              direction="row"
              justifyContent="space-between"
              gap={2}
              sx={{ mb: 0.75 }}
            >
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {name}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {size}
              </Typography>
            </Stack>
            {capacity !== null && (
              <LinearProgress
                variant="determinate"
                aria-label={`${name}: ${size} places taken`}
                value={Math.min(100, (enrolled / Math.max(capacity, 1)) * 100)}
                sx={{ height: 8, borderRadius: 0.4 }}
              />
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
