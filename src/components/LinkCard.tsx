import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import ClientLink from "@/components/navigation/ClientLink";

/** A grid of cards that fits as many columns as the screen allows. */
export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gap: 2,
        gridTemplateColumns: "repeat(auto-fill, minmax(min(280px, 100%), 1fr))",
      }}
    >
      {children}
    </Box>
  );
}

/** A card that opens another page, with optional details under its title. */
export default function LinkCard({
  href,
  title,
  children,
}: {
  href: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <Card
      component={ClientLink}
      href={href}
      sx={{
        display: "block",
        p: 2.5,
        transition: "border-color .15s, box-shadow .15s",
        "&:hover, &:focus-visible": {
          borderColor: "primary.main",
          boxShadow: "0 6px 20px rgba(10, 60, 50, .10)",
        },
      }}
    >
      <Stack direction="row" alignItems="center" gap={1}>
        <Typography
          sx={{
            flexGrow: 1,
            fontSize: 17,
            fontWeight: 700,
            overflowWrap: "anywhere",
          }}
        >
          {title}
        </Typography>
        <ChevronRightIcon sx={{ color: "text.secondary" }} />
      </Stack>
      {children}
    </Card>
  );
}
