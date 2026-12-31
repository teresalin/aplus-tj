import "@fontsource-variable/plus-jakarta-sans";
import "@/styles/globals.css";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import AppProviders from "@/components/providers/AppProviders";
import {
  COLOR_MODE_COOKIE,
  parseColorMode,
} from "@/components/providers/color-mode";
import AppShell from "@/components/layout/AppShell";
import { getSession } from "@/lib/authz";

export const metadata: Metadata = {
  title: { default: "A Plus", template: "%s | A Plus" },
  description: "Cram school management for classes, students, and staff.",
  icons: { icon: "/favicon.ico" },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [session, cookieStore] = await Promise.all([getSession(), cookies()]);
  const initialMode = parseColorMode(cookieStore.get(COLOR_MODE_COOKIE)?.value);

  return (
    <html lang="en">
      <body>
        <AppProviders initialMode={initialMode}>
          <AppShell user={session?.user ?? null}>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
