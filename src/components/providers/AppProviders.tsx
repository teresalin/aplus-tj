"use client";

import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { useLocale } from "next-intl";
import React from "react";
// The date pickers use it, by the name passed to `adapterLocale`.
import "dayjs/locale/zh-tw";

import { buildTheme, type ColorMode } from "@/styles/theme";
import { SnackbarProvider } from "@/components/feedback/SnackbarProvider";
import { COLOR_MODE_COOKIE } from "./color-mode";

const ColorModeContext = React.createContext<{
  mode: ColorMode;
  toggleColorMode: () => void;
} | null>(null);

export function useColorMode() {
  const context = React.useContext(ColorModeContext);
  if (!context) {
    throw new Error("useColorMode must be used within AppProviders");
  }
  return context;
}

/** Client-side providers shared by every page (styling, theme, dates, notifications). */
export default function AppProviders({
  initialMode,
  children,
}: {
  initialMode: ColorMode;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const [mode, setMode] = React.useState(initialMode);

  const colorMode = React.useMemo(
    () => ({
      mode,
      toggleColorMode: () => {
        const next = mode === "light" ? "dark" : "light";
        document.cookie = `${COLOR_MODE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        setMode(next);
      },
    }),
    [mode],
  );

  const theme = React.useMemo(() => buildTheme(mode, locale), [mode, locale]);

  return (
    <AppRouterCacheProvider>
      <ColorModeContext.Provider value={colorMode}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <LocalizationProvider
            dateAdapter={AdapterDayjs}
            adapterLocale={locale.toLowerCase()}
          >
            <SnackbarProvider>{children}</SnackbarProvider>
          </LocalizationProvider>
        </ThemeProvider>
      </ColorModeContext.Provider>
    </AppRouterCacheProvider>
  );
}
