import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { getSession } from "@/lib/authz";

/** Public landing page. */
export default async function HomePage() {
  const session = await getSession();

  return (
    <Box
      sx={{
        minHeight: "70dvh",
        display: "grid",
        alignItems: "center",
        gap: 4,
        gridTemplateColumns: { md: "1.2fr 1fr" },
      }}
    >
      <Box>
        <Typography
          variant="h1"
          sx={{ fontSize: { xs: "2.5rem", md: "3.5rem" }, lineHeight: 1.08 }}
        >
          Your school day, in one place
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ mt: 2.5, mb: 4, fontSize: "1.125rem", maxWidth: 460 }}
        >
          Classes, sessions, attendance, and assignments for A Plus staff.
        </Typography>
        <Button
          variant="contained"
          size="large"
          href={session ? "/dashboard" : "/api/auth/signin"}
        >
          {session ? "Go to dashboard" : "Sign in with Google"}
        </Button>
      </Box>
      <Box
        component="img"
        src="/owl.png"
        alt=""
        sx={{
          width: "100%",
          maxWidth: 320,
          mx: "auto",
          order: { xs: -1, md: 0 },
          maxHeight: { xs: 160, md: "none" },
          objectFit: "contain",
        }}
      />
    </Box>
  );
}
