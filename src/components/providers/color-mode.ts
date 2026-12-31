import type { ColorMode } from "@/styles/theme";

/** Remembers the viewer's choice, so the server can render the right theme. */
export const COLOR_MODE_COOKIE = "color-mode";

export function parseColorMode(value: string | undefined): ColorMode {
  return value === "dark" ? "dark" : "light";
}
