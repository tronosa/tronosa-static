import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getPublishedPosts } from "@/lib/content/registry";
import { createSeoMetadata } from "@/lib/seo/metadata";

import { createPageEntry, SITE_URL } from "./seo.fixtures";

const IMAGEKIT_ENV_KEY = "NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT";

const STAGING_ENDPOINT = "https://ik.imagekit.io/tronosastaging";
const PRODUCTION_ENDPOINT = "https://ik.imagekit.io/tronosa";

const SOCIAL_IMAGE = {
  src: "/seo/home.jpg",
  alt: "TronoÅ¡a social preview",
  width: 1200,
  height: 630,
};

function createSocialPage(src = SOCIAL_IMAGE.src) {
  return createPageEntry({
    seo: {
      openGraph: {
        image: {
          ...SOCIAL_IMAGE,
          src,
        },
      },
    },
  });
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

describe("Social image metadata", () => {
  it.each([
    {
      environment: "staging",
      endpoint: STAGING_ENDPOINT,
    },
    {
      environment: "production",
      endpoint: PRODUCTION_ENDPOINT,
    },
  ])(
    "resolves social images using the $environment CDN endpoint",
    ({ environment, endpoint }) => {
      vi.stubEnv("APP_ENV", environment);
      vi.stubEnv(IMAGEKIT_ENV_KEY, endpoint);

      const metadata = createSeoMetadata(createSocialPage());

      const expectedUrl = `${endpoint}/seo/home.jpg`;

      expect(metadata.openGraph).toMatchObject({
        images: [
          {
            url: expectedUrl,
            width: SOCIAL_IMAGE.width,
            height: SOCIAL_IMAGE.height,
            alt: SOCIAL_IMAGE.alt,
          },
        ],
      });

      expect(metadata.twitter).toMatchObject({
        card: "summary_large_image",
        images: [{ url: expectedUrl, alt: SOCIAL_IMAGE.alt }],
      });
    },
  );

  it.each([
    "/seo/home.jpg",
    "seo/home.jpg",
    "/assets/seo/home.jpg",
    "assets/seo/home.jpg",
  ])("normalizes relative social image paths: %s", (src) => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const metadata = createSeoMetadata(createSocialPage(src));

    const expectedUrl = `${STAGING_ENDPOINT}/seo/home.jpg`;

    expect(metadata.openGraph).toMatchObject({
      images: [{ url: expectedUrl }],
    });

    expect(metadata.twitter).toMatchObject({
      images: [{ url: expectedUrl, alt: SOCIAL_IMAGE.alt }],
    });
  });

  it("generates absolute local asset URLs without a CDN endpoint", () => {
    const metadata = createSeoMetadata(createSocialPage());

    const expectedUrl = `${SITE_URL}/assets/seo/home.jpg`;

    expect(metadata.openGraph).toMatchObject({
      images: [{ url: expectedUrl }],
    });

    expect(metadata.twitter).toMatchObject({
      images: [{ url: expectedUrl, alt: SOCIAL_IMAGE.alt }],
    });
  });

  it("accepts absolute URLs from the configured CDN endpoint", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const src = `${STAGING_ENDPOINT}/seo/home.jpg`;

    const metadata = createSeoMetadata(createSocialPage(src));

    expect(metadata.openGraph).toMatchObject({
      images: [{ url: src }],
    });

    expect(metadata.twitter).toMatchObject({
      images: [{ url: src, alt: SOCIAL_IMAGE.alt }],
    });
  });

  it("does not apply automatic transformations to social images", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const metadata = createSeoMetadata(createSocialPage());

    expect(metadata.openGraph).toMatchObject({
      images: [
        {
          url: `${STAGING_ENDPOINT}/seo/home.jpg`,
        },
      ],
    });
  });

  it("rejects social images from an unsupported CDN source", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = createSocialPage("https://example.org/seo/home.jpg");

    expect(() => createSeoMetadata(entry)).toThrow("Unsupported image source");
  });

  it("rejects social images outside the configured CDN project", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = createSocialPage(
      "https://ik.imagekit.io/another-project/seo/home.jpg",
    );

    expect(() => createSeoMetadata(entry)).toThrow("Unsupported image source");
  });

  it("preserves metadata without an available social image", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const metadata = createSeoMetadata(createPageEntry());

    expect(metadata.openGraph).toMatchObject({
      images: [],
    });

    expect(metadata.twitter).toMatchObject({
      card: "summary",
    });

    expect(metadata.twitter).not.toHaveProperty("images");
  });
});

describe("Article social image metadata", () => {
  function getArticleEntry() {
    const entry = getPublishedPosts("en").find(
      (article) => article.data.preview.image,
    );

    if (!entry) {
      throw new Error("Missing published article with a preview image.");
    }

    return entry;
  }

  it("resolves article preview images through the CDN", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = getArticleEntry();
    const previewImage = entry.data.preview.image;

    if (!previewImage) {
      throw new Error("Missing article preview image.");
    }

    const metadata = createSeoMetadata({
      ...entry,
      data: {
        ...entry.data,
        seo: {
          ...entry.data.seo,
          openGraph: undefined,
        },
      },
    });

    const expectedUrl = new URL(
      previewImage.src.replace(/^\/+/, "").replace(/^assets\//, ""),
      `${STAGING_ENDPOINT}/`,
    ).toString();

    expect(metadata.openGraph).toMatchObject({
      type: "article",
      images: [
        {
          url: expectedUrl,
          width: previewImage.width,
          height: previewImage.height,
          alt: previewImage.alt,
        },
      ],
    });

    expect(metadata.twitter).toMatchObject({
      images: [{ url: expectedUrl, alt: previewImage.alt }],
    });
  });

  it("prioritizes an explicit social image over the article preview", () => {
    vi.stubEnv(IMAGEKIT_ENV_KEY, STAGING_ENDPOINT);

    const entry = getArticleEntry();

    const metadata = createSeoMetadata({
      ...entry,
      data: {
        ...entry.data,
        seo: {
          ...entry.data.seo,
          openGraph: {
            image: SOCIAL_IMAGE,
          },
        },
      },
    });

    const expectedUrl = `${STAGING_ENDPOINT}/seo/home.jpg`;

    expect(metadata.openGraph).toMatchObject({
      type: "article",
      images: [
        {
          url: expectedUrl,
          width: SOCIAL_IMAGE.width,
          height: SOCIAL_IMAGE.height,
          alt: SOCIAL_IMAGE.alt,
        },
      ],
    });

    expect(metadata.twitter).toMatchObject({
      images: [{ url: expectedUrl, alt: SOCIAL_IMAGE.alt }],
    });
  });
});
