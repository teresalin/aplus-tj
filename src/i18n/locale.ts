/** Every language the app offers, named in that language. */
export const LANGUAGE_NAMES = { en: "English", "zh-TW": "繁體中文" } as const;

export type Locale = keyof typeof LANGUAGE_NAMES;

export const LOCALES = Object.keys(LANGUAGE_NAMES) as Locale[];

const DEFAULT_LOCALE: Locale = "en";

/** Remembers the viewer's choice, so the server can render the right language. */
export const LOCALE_COOKIE = "locale";

export function parseLocale(value: string | undefined): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;
}
