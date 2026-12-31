"use client";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import Link from "next/link";

/** Links back to the list a detail page belongs to. */
export default function BackButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Button
      component={Link}
      href={href}
      color="inherit"
      size="small"
      startIcon={<ArrowBackIcon />}
      sx={{ color: "text.secondary", ml: -1, mb: 1, px: 1 }}
    >
      {label}
    </Button>
  );
}
