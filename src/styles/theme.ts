import {
  alpha,
  createTheme,
  type PaletteOptions,
  type ThemeOptions,
} from "@mui/material/styles";
import { zhTW } from "@mui/material/locale";
import { zhTW as gridZhTW } from "@mui/x-data-grid/locales";
// The date pickers have no zhTW; zhHK is in Traditional Chinese too.
import { zhHK as pickersZhHK } from "@mui/x-date-pickers/locales";
import type {} from "@mui/x-data-grid/themeAugmentation";

import type { Locale } from "@/i18n/locale";

export type ColorMode = "light" | "dark";

const palettes: Record<ColorMode, PaletteOptions> = {
  light: {
    primary: { main: "#0f766e" },
    secondary: { main: "#b4552d" },
    success: { main: "#126b32" },
    warning: { main: "#924005" },
    error: { main: "#b91c1c" },
    info: { main: "#1d64a8" },
    background: { default: "#f6f8f7", paper: "#ffffff" },
    text: { primary: "#14201d", secondary: "#586762" },
    divider: "#e2e8e5",
  },
  dark: {
    primary: { main: "#4fd1bd", contrastText: "#04211d" },
    secondary: { main: "#eda27b", contrastText: "#2b1206" },
    success: { main: "#5fd38a" },
    warning: { main: "#f4b860" },
    error: { main: "#f58b8b" },
    info: { main: "#7cbcf2" },
    background: { default: "#0e1513", paper: "#16201d" },
    text: { primary: "#e8efec", secondary: "#9db0aa" },
    divider: "#273530",
  },
};

/** Texts built into MUI itself, such as the data grid's. They are English by default. */
const localeTexts: Record<Locale, object[]> = {
  en: [],
  "zh-TW": [zhTW, gridZhTW, pickersZhHK],
};

export function buildTheme(mode: ColorMode, locale: Locale) {
  const options: ThemeOptions = {
    palette: { mode, ...palettes[mode] },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily:
        '"Plus Jakarta Sans Variable", "PingFang TC", "Microsoft JhengHei", "Noto Sans TC", system-ui, sans-serif',
      h1: { fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.02em" },
      h2: { fontSize: "1.0625rem", fontWeight: 700 },
      button: { fontWeight: 600, textTransform: "none" },
    },
    components: {
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiCard: {
        defaultProps: { variant: "outlined" },
        styleOverrides: { root: { borderRadius: 14 } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { minHeight: 40, paddingInline: 16 } },
      },
      MuiTextField: { defaultProps: { fullWidth: true } },
      MuiDialog: {
        styleOverrides: { paper: { margin: 16, borderRadius: 18 } },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontSize: "1.25rem",
            fontWeight: 700,
            padding: "24px 24px 8px",
          },
        },
      },
      MuiDialogActions: {
        styleOverrides: { root: { padding: "16px 24px 24px" } },
      },
      MuiTabs: {
        defaultProps: { variant: "scrollable", scrollButtons: "auto" },
        styleOverrides: { indicator: { height: 3, borderRadius: 3 } },
      },
      MuiTab: {
        styleOverrides: { root: { minWidth: 0, paddingInline: 14 } },
      },
      MuiDataGrid: {
        styleOverrides: {
          root: ({ theme }) => ({
            "--DataGrid-containerBackground": theme.palette.background.paper,
            backgroundColor: theme.palette.background.paper,
            borderColor: theme.palette.divider,
            borderRadius: 14,
            "& .MuiDataGrid-cell": { borderColor: theme.palette.divider },
            "& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus": {
              outlineOffset: -2,
            },
            "& .MuiDataGrid-row:hover": {
              backgroundColor: alpha(theme.palette.primary.main, 0.06),
            },
          }),
          columnHeaderTitle: ({ theme }) => ({
            color: theme.palette.text.secondary,
            fontSize: "0.8125rem",
            fontWeight: 600,
          }),
        },
      },
    },
  };
  return createTheme(options, ...localeTexts[locale]);
}
