import type { Metadata } from "next";

import { localeConfig } from "@/i18n/config";
import { getEnvironment } from "@/lib/environment";
import { resolveImageUrl } from "@/lib/media/resolve-image-url";

import { getPublishedContent, type ContentEntry } from "@/lib/content/registry";

import { getLanguageAlternates } from "./alternates";
import { absoluteUrl, getSeoConfig } from "./config";
import { getCanonicalUrl } from "./urls";

import {
  isPublished,
  isSearchIndexingAllowed,
  isCanonicalIndexable,
} from "./indexability";

function getOpenGraphAlternateLocales(
  entry: ContentEntry,
  publishedContent: readonly ContentEntry[],
): string[] {
  const currentLocale = localeConfig[entry.locale].openGraphLocale;

  const alternateLocales = publishedContent
    .filter(
      (candidate) =>
        candidate.kind === entry.kind &&
        candidate.data.id === entry.data.id &&
        candidate.locale !== entry.locale,
    )
    .map((candidate) => localeConfig[candidate.locale].openGraphLocale)
    .filter((locale) => locale !== currentLocale);

  return [...new Set(alternateLocales)];
}

export function createSeoMetadata(entry: ContentEntry): Metadata {
  const config = getSeoConfig();
  const { isIndexable } = getEnvironment();
  const { seo } = entry.data;

  const publishedContent = getPublishedContent();

  const index = isSearchIndexingAllowed(entry);

  const follow = isIndexable && isPublished(entry) && seo.follow;

  const canonical = getCanonicalUrl(entry);

  const title = seo.title;
  const description = seo.description;

  const ogTitle = seo.openGraph?.title ?? title;
  const ogDescription = seo.openGraph?.description ?? description;

  const ogImage =
    seo.openGraph?.image ??
    (entry.kind === "article" ? entry.data.preview.image : undefined);

  const resolvedImage = ogImage
    ? {
        url: absoluteUrl(resolveImageUrl(ogImage.src)),
        width: ogImage.width,
        height: ogImage.height,
        alt: ogImage.alt,
      }
    : undefined;

  const alternateLocales = getOpenGraphAlternateLocales(
    entry,
    publishedContent,
  );

  const openGraph = {
    title: ogTitle,
    description: ogDescription,
    url: canonical,
    siteName: config.name,
    locale: localeConfig[entry.locale].openGraphLocale,
    ...(alternateLocales.length > 0 && {
      alternateLocale: alternateLocales,
    }),
    images: resolvedImage ? [resolvedImage] : [],
  };

  return {
    metadataBase: new URL(config.url),

    title,
    description,
    applicationName: config.name,

    alternates: {
      canonical,

      ...(index &&
        isCanonicalIndexable(entry) && {
          languages: getLanguageAlternates(entry, publishedContent),
        }),
    },

    robots: {
      index,
      follow,
      googleBot: {
        index,
        follow,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },

    openGraph:
      entry.kind === "article"
        ? {
            ...openGraph,
            type: "article",
            publishedTime: entry.data.publishedAt,
            modifiedTime: entry.data.modifiedAt,
            authors: [entry.data.author.name],
          }
        : {
            ...openGraph,
            type: "website",
          },

    twitter: {
      card:
        seo.twitter?.card ??
        (resolvedImage ? "summary_large_image" : "summary"),
      title: ogTitle,
      description: ogDescription,
      ...(resolvedImage && {
        images: [
          {
            url: resolvedImage.url,
            alt: resolvedImage.alt,
          },
        ],
      }),
    },
  };
}
