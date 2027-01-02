import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import LandingPage from "./LandingPage";
import { LANGUAGES, landingOf, languageAt } from "./languages";
import { landingMetadata } from "./seo";

afterEach(() => vi.unstubAllEnvs());

describe("landing texts", () => {
  it("have the same parts in every language", () => {
    const shape = (language: (typeof LANGUAGES)[number]) => {
      const { content } = landingOf(language);
      return [
        content.features.length,
        content.status.map(([, items]) => items.length),
        content.questions.length,
      ];
    };
    for (const language of LANGUAGES) {
      expect(shape(language), language).toEqual(shape("en"));
    }
  });

  it("have their own title and description", () => {
    for (const key of ["title", "description"] as const) {
      const texts = LANGUAGES.map((code) => landingOf(code).content[key]);
      expect(new Set(texts).size).toBe(LANGUAGES.length);
    }
  });
});

describe("languageAt", () => {
  it("knows only the exact landing addresses", () => {
    expect(languageAt("/")).toBe("en");
    expect(languageAt("/zh-TW")).toBe("zh-TW");
    for (const path of ["/en", "/zh-TW/classes", "/classes", "/toString"]) {
      expect(languageAt(path), path).toBeUndefined();
    }
  });
});

describe("search engines", () => {
  it("get no page without SITE_URL", () => {
    vi.stubEnv("SITE_URL", "");
    // The root layout's "noindex" then applies.
    expect(landingMetadata("ja")).not.toHaveProperty("robots");
    expect(sitemap()).toEqual([]);
    expect(robots()).not.toHaveProperty("sitemap");
  });

  it("get every language, each pointing to all others, with SITE_URL", () => {
    vi.stubEnv("SITE_URL", "https://example.com/");
    const { robots: indexing, alternates } = landingMetadata("ja");
    expect(indexing).toEqual({ index: true, follow: true });
    expect(alternates?.canonical).toBe("https://example.com/ja");
    expect(Object.keys(alternates?.languages ?? {})).toEqual([
      ...LANGUAGES,
      "x-default",
    ]);
    expect(alternates?.languages).toMatchObject({
      en: "https://example.com/",
      "zh-TW": "https://example.com/zh-TW",
      "x-default": "https://example.com/",
    });
    expect(sitemap()).toHaveLength(LANGUAGES.length);
    expect(robots().sitemap).toBe("https://example.com/sitemap.xml");
  });
});

describe("LandingPage", () => {
  it("offers early access only with a contact address", () => {
    vi.stubEnv("CONTACT_EMAIL", "");
    expect(renderToStaticMarkup(<LandingPage language="en" />)).not.toContain(
      "mailto:",
    );
    vi.stubEnv("CONTACT_EMAIL", "hello@example.com");
    expect(renderToStaticMarkup(<LandingPage language="en" />)).toContain(
      "mailto:hello@example.com",
    );
  });

  it("names its language and links to all of them", () => {
    const html = renderToStaticMarkup(<LandingPage language="ko" />);
    expect(html).toMatch(/<div[^>]* lang="ko"/);
    expect(html.match(/hrefLang=/gi)).toHaveLength(LANGUAGES.length);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});
