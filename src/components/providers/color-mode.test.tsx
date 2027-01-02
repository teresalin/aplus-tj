import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup as render } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ColorMode } from "@/styles/theme";
import AppProviders, { useColorMode } from "./AppProviders";
import { COLOR_MODE_COOKIE, parseColorMode } from "./color-mode";

afterEach(() => vi.unstubAllGlobals());

describe("parseColorMode", () => {
  it.each([
    ["dark", "dark"],
    ["light", "light"],
    ["blue", "light"],
    [undefined, "light"],
  ])("reads %s as %s", (value, mode) => {
    expect(parseColorMode(value)).toBe(mode);
  });
});

describe("toggleColorMode", () => {
  it.each<[ColorMode, ColorMode]>([
    ["light", "dark"],
    ["dark", "light"],
  ])("from %s, remembers %s for the next visit", (from, to) => {
    let toggle = () => {};
    const Probe = () => {
      toggle = useColorMode().toggleColorMode;
      return null;
    };
    render(
      <NextIntlClientProvider locale="en">
        <AppProviders initialMode={from}>
          <Probe />
        </AppProviders>
      </NextIntlClientProvider>,
    );
    const document = { cookie: "" };
    vi.stubGlobal("document", document);
    toggle();

    const [name, value] = document.cookie.split(";")[0].split("=");
    expect(name).toBe(COLOR_MODE_COOKIE);
    expect(parseColorMode(value)).toBe(to);
  });
});
