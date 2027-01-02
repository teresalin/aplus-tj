import "@fontsource-variable/plus-jakarta-sans";
import "@/styles/globals.css";

import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";

import AppProviders from "@/components/providers/AppProviders";
import {
  COLOR_MODE_COOKIE,
  parseColorMode,
} from "@/components/providers/color-mode";
import AppShell from "@/components/layout/AppShell";
import { getSession } from "@/lib/authz";
import { LANGUAGE_HEADER, LANGUAGES } from "@/modules/landing/languages";

export const metadata: Metadata = {
  title: { default: "A Plus", template: "%s | A Plus" },
  description: "Cram school management for classes, students, and staff.",
  icons: { icon: "/favicon.ico" },
  // Only the landing pages belong in search results.
  robots: { index: false },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [session, cookieStore, requestHeaders] = await Promise.all([
    getSession(),
    cookies(),
    headers(),
  ]);
  const initialMode = parseColorMode(cookieStore.get(COLOR_MODE_COOKIE)?.value);
  const landing = requestHeaders.get(LANGUAGE_HEADER);

  return (
    <html lang={LANGUAGES.find((code) => code === landing) ?? "en"}>
      <body>
        <AppProviders initialMode={initialMode}>
          <AppShell user={session?.user ?? null}>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
