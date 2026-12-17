import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { locales } from "@/i18n/config";
import { getContentById } from "@/lib/content/registry";
import { createWebPageSchema } from "@/lib/seo/structured-data/webpage";

import { SITE_URL } from "./seo.fixtures";

const pageTypes = [
  ["home", "WebPage"],
  ["our-story", "AboutPage"],
  ["our-water", "WebPage"],
  ["community", "WebPage"],
  ["contact", "ContactPage"],
  ["blog", "CollectionPage"],
  ["products", "CollectionPage"],
  ["partners", "WebPage"],
  ["horeca", "WebPage"],
  ["corporate-water", "WebPage"],
  ["distribution", "WebPage"],
  ["store-locator", "WebPage"],
  ["privacy-policy", "WebPage"],
  ["cookie-policy", "WebPage"],
] as const;

beforeEach(() => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("SITE_URL", SITE_URL);
  vi.stubEnv("SEO_INDEXING_ENABLED", "true");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(locales)("WebPage structured data types — %s", (locale) => {
  it.each(pageTypes)("generates %s as %s", (pageId, expectedType) => {
    const entry = getContentById("page", locale, pageId);

    if (!entry) {
      throw new Error(`Missing page: ${locale}/${pageId}`);
    }

    expect(createWebPageSchema(entry)).toMatchObject({
      "@type": expectedType,
      inLanguage: locale,
      isPartOf: {
        "@id": `${SITE_URL}/#website`,
      },
    });
  });
});
