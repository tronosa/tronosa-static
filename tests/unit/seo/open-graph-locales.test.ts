import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { Locale } from "@/i18n/config";

import { getContentById } from "@/lib/content/registry";
import { createSeoMetadata } from "@/lib/seo/metadata";

import { createPageEntry, SITE_URL } from "./seo.fixtures";

const localeCases = [
  {
    locale: "sr-Cyrl",
    expectedLocale: "sr_RS",
    expectedAlternates: ["en_US"],
  },
  {
    locale: "sr-Latn",
    expectedLocale: "sr_RS",
    expectedAlternates: ["en_US"],
  },
  {
    locale: "en",
    expectedLocale: "en_US",
    expectedAlternates: ["sr_RS"],
  },
] as const;

function getHomeEntry(locale: Locale) {
  const entry = getContentById("page", locale, "home");

  if (!entry) {
    throw new Error(`Missing homepage for locale: ${locale}`);
  }

  return entry;
}

beforeEach(() => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("SITE_URL", SITE_URL);
  vi.stubEnv("SEO_INDEXING_ENABLED", "true");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Open Graph alternate locales", () => {
  it.each(localeCases)(
    "generates correct Open Graph locales for $locale",
    ({ locale, expectedLocale, expectedAlternates }) => {
      const entry = getHomeEntry(locale);
      const metadata = createSeoMetadata(entry);

      expect(metadata.openGraph).toMatchObject({
        locale: expectedLocale,
        alternateLocale: expectedAlternates,
      });
    },
  );

  it("deduplicates equivalent Serbian Open Graph locales", () => {
    const metadata = createSeoMetadata(getHomeEntry("en"));

    expect(metadata.openGraph?.alternateLocale).toEqual(["sr_RS"]);
  });

  it.each(localeCases)(
    "excludes the current Open Graph locale for $locale",
    ({ locale, expectedLocale }) => {
      const metadata = createSeoMetadata(getHomeEntry(locale));

      expect(metadata.openGraph?.alternateLocale).not.toContain(expectedLocale);
    },
  );

  it("omits alternate locales when translations are unavailable", () => {
    const entry = createPageEntry();
    const metadata = createSeoMetadata(entry);

    expect(metadata.openGraph?.alternateLocale).toBeUndefined();
  });

  it.each(["development", "staging", "production"])(
    "preserves Open Graph locales when indexing is disabled in %s",
    (environment) => {
      vi.stubEnv("APP_ENV", environment);
      vi.stubEnv("SEO_INDEXING_ENABLED", "false");

      const metadata = createSeoMetadata(getHomeEntry("en"));

      expect(metadata.openGraph).toMatchObject({
        locale: "en_US",
        alternateLocale: ["sr_RS"],
      });

      expect(metadata.robots).toMatchObject({
        index: false,
        follow: false,
      });

      expect(metadata.alternates?.languages).toBeUndefined();
    },
  );
});
