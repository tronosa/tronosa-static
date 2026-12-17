import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { locales } from "@/i18n/config";
import { getPublishedPosts } from "@/lib/content/registry";
import { getSeoConfig } from "@/lib/seo/config";
import { createBlogPostingSchema } from "@/lib/seo/structured-data/blog-posting";
import { getContentUrl } from "@/lib/seo/urls";

import { SITE_URL } from "./seo.fixtures";

const IMAGEKIT_ENV_KEY = "NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT";

const STAGING_ENDPOINT = "https://ik.imagekit.io/tronosastaging";

const ARTICLE_IMAGE = {
  src: "/images/article-preview.webp",
  alt: "Article preview",
  width: 1200,
  height: 630,
};

function createArticleEntry() {
  const entry = getPublishedPosts("en")[0];

  if (!entry) {
    throw new Error("Missing published article fixture.");
  }

  return {
    ...entry,
    data: {
      ...entry.data,
      preview: {
        ...entry.data.preview,
        image: ARTICLE_IMAGE,
      },
    },
  };
}

beforeEach(() => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("SITE_URL", SITE_URL);
  vi.stubEnv("SEO_INDEXING_ENABLED", "true");
  vi.stubEnv(IMAGEKIT_ENV_KEY, undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("BlogPosting structured data", () => {
  it("generates article information and entity relationships", () => {
    const entry = createArticleEntry();
    const url = getContentUrl(entry);

    expect(createBlogPostingSchema(entry)).toMatchObject({
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      mainEntityOfPage: {
        "@id": `${url}#webpage`,
      },
      headline: entry.data.seo.title,
      description: entry.data.seo.description,
      datePublished: entry.data.publishedAt,
      dateModified: entry.data.modifiedAt,
      author: {
        "@type": entry.data.author.type,
        name: entry.data.author.name,
      },
      publisher: {
        "@id": getSeoConfig().organizationId,
      },
    });
  });

  it.each(locales)(
    "generates the correct article language for %s",
    (locale) => {
      const entry = getPublishedPosts(locale)[0];

      if (!entry) {
        throw new Error(`Missing published article for ${locale}.`);
      }

      expect(createBlogPostingSchema(entry)).toMatchObject({
        inLanguage: locale,
      });
    },
  );

  it("resolves the article image through ImageKit", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = createArticleEntry();

    expect(createBlogPostingSchema(entry)).toMatchObject({
      image: {
        "@type": "ImageObject",
        url: `${STAGING_ENDPOINT}/images/article-preview.webp`,
        width: 1200,
        height: 630,
      },
    });
  });

  it("generates an absolute local image URL without ImageKit", () => {
    const entry = createArticleEntry();

    expect(createBlogPostingSchema(entry)).toMatchObject({
      image: {
        "@type": "ImageObject",
        url: `${SITE_URL}/assets/images/article-preview.webp`,
        width: 1200,
        height: 630,
      },
    });
  });

  it("normalizes the assets prefix for CDN images", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = createArticleEntry();

    entry.data.preview.image = {
      ...ARTICLE_IMAGE,
      src: "/assets/images/article-preview.webp",
    };

    expect(createBlogPostingSchema(entry)).toMatchObject({
      image: {
        url: `${STAGING_ENDPOINT}/images/article-preview.webp`,
      },
    });
  });

  it("rejects images from unsupported CDN sources", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = createArticleEntry();

    entry.data.preview.image = {
      ...ARTICLE_IMAGE,
      src: "https://example.org/article-preview.webp",
    };

    expect(() => createBlogPostingSchema(entry)).toThrow(
      "Unsupported image source",
    );
  });
});
