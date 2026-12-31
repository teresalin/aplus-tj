import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/** Makes a field span both columns of its FormSection. */
export const fullRowSx = { gridColumn: "1 / -1" };

/** A titled group of form fields, in two columns where there is room. */
export default function FormSection({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ pt: 1, "& + &": { mt: 3 } }}>
      {title && (
        <Typography component="h3" sx={{ fontWeight: 700, mb: 2 }}>
          {title}
        </Typography>
      )}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
          },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
