import type { MetadataRoute } from "next";

import { LANGUAGES, landingPath } from "@/modules/landing/languages";
import { alternates, siteUrl } from "@/modules/landing/seo";

// Reads SITE_URL when asked, not when built.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  if (!site) return [];
  return LANGUAGES.map((language) => ({
    url: site + landingPath(language),
    alternates: { languages: alternates(site) },
  }));
}
