import Box from "@mui/material/Box";
import Link from "next/link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export default function Brand({ href }: { href: string }) {
  return (
    <Stack
      component={Link}
      href={href}
      direction="row"
      alignItems="center"
      spacing={1.25}
    >
      <Box
        component="img"
        src="/owl.png"
        alt=""
        sx={{ width: 34, height: 34 }}
      />
      <Typography
        component="span"
        sx={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em" }}
      >
        A Plus
      </Typography>
    </Stack>
  );
}
