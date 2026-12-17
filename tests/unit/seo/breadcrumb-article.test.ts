import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { locales } from "@/i18n/config";
import { getPublishedPosts } from "@/lib/content/registry";

import { createBreadcrumbSchema } from "@/lib/seo/structured-data/breadcrumb";

import { getBlogUrl, getContentUrl, getLocaleHomeUrl } from "@/lib/seo/urls";

import { SITE_URL } from "./seo.fixtures";

beforeEach(() => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("SITE_URL", SITE_URL);
  vi.stubEnv("SEO_INDEXING_ENABLED", "true");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Article breadcrumb structured data", () => {
  it.each(locales)(
    "generates the complete article hierarchy for %s",
    async (locale) => {
      const articles = getPublishedPosts(locale);

      expect(articles.length).toBeGreaterThan(0);

      for (const article of articles) {
        const articleUrl = getContentUrl(article);

        const breadcrumb = await createBreadcrumbSchema(article);

        expect(breadcrumb).toEqual({
          "@type": "BreadcrumbList",
          "@id": `${articleUrl}#breadcrumb`,
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: expect.any(String),
              item: getLocaleHomeUrl(locale),
            },
            {
              "@type": "ListItem",
              position: 2,
              name: expect.any(String),
              item: getBlogUrl(locale),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: article.data.seo.title,
              item: articleUrl,
            },
          ],
        });
      }
    },
  );
});
