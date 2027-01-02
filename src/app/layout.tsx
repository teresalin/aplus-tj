import "@fontsource-variable/plus-jakarta-sans";
import "@/styles/globals.css";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import AppProviders from "@/components/providers/AppProviders";
import {
  COLOR_MODE_COOKIE,
  parseColorMode,
} from "@/components/providers/color-mode";
import AppShell from "@/components/layout/AppShell";
import { getSession } from "@/lib/authz";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App");
  return {
    title: { default: "A Plus", template: "%s | A Plus" },
    description: t("description"),
    icons: { icon: "/favicon.ico" },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [session, cookieStore, locale] = await Promise.all([
    getSession(),
    cookies(),
    getLocale(),
  ]);
  const initialMode = parseColorMode(cookieStore.get(COLOR_MODE_COOKIE)?.value);

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
          <AppProviders initialMode={initialMode}>
            <AppShell user={session?.user ?? null}>{children}</AppShell>
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
