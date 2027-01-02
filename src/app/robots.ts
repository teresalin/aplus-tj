import type { MetadataRoute } from "next";

import { siteUrl } from "@/modules/landing/seo";

// Reads SITE_URL when asked, not when built.
export const dynamic = "force-dynamic";

/**
 * Crawling stays allowed without SITE_URL: a search engine has to read a page
 * to learn that it should leave it out.
 */
export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    ...(site && { sitemap: `${site}/sitemap.xml` }),
  };
}
