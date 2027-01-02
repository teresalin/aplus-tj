import type { Metadata } from "next";

import { LANGUAGES, landingOf, landingPath, type Language } from "./languages";

/**
 * The public address, such as "https://example.com". Without it, search
 * engines are asked to stay away, so a test site never competes with the real one.
 */
export const siteUrl = () => process.env.SITE_URL?.replace(/\/+$/, "") || null;

/** Every language's address, for hreflang. Search engines need complete ones. */
export const alternates = (site: string) => ({
  ...Object.fromEntries(
    LANGUAGES.map((language) => [language, site + landingPath(language)]),
  ),
  "x-default": `${site}/`,
});

export function landingMetadata(language: Language): Metadata {
  const { title, description } = landingOf(language).content;
  const site = siteUrl();
  const text = { title: { absolute: title }, description };
  if (!site) return text;

  const url = site + landingPath(language);
  const image = {
    url: `${site}/og.png`,
    width: 1200,
    height: 630,
    alt: "A Plus",
  };
  return {
    ...text,
    robots: { index: true, follow: true },
    alternates: { canonical: url, languages: alternates(site) },
    openGraph: {
      type: "website",
      siteName: "A Plus",
      title,
      description,
      url,
      locale: language.replace("-", "_"),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/** What the product is, in the form search engines read. */
export function structuredData(language: Language) {
  const site = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "A Plus",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: landingOf(language).content.description,
    ...(site && { url: site + landingPath(language) }),
  };
}
