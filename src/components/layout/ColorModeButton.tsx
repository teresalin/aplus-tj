"use client";

import DarkModeIcon from "@mui/icons-material/DarkModeOutlined";
import IconButton from "@mui/material/IconButton";
import LightModeIcon from "@mui/icons-material/LightModeOutlined";
import Tooltip from "@mui/material/Tooltip";
import { useTranslations } from "next-intl";

import { useColorMode } from "@/components/providers/AppProviders";

export default function ColorModeButton() {
  const t = useTranslations("Shell");
  const { mode, toggleColorMode } = useColorMode();
  const label = t(mode === "light" ? "useDarkMode" : "useLightMode");

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={toggleColorMode}>
        {mode === "light" ? <DarkModeIcon /> : <LightModeIcon />}
      </IconButton>
    </Tooltip>
  );
}
