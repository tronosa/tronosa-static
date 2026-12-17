import type { ContentEntry } from "@/lib/content/registry";

import { getSeoConfig } from "../config";
import { getContentUrl } from "../urls";

type WebPageType = "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage";

function resolveWebPageType(entry: ContentEntry): WebPageType {
  if (entry.kind !== "page") {
    return "WebPage";
  }

  switch (entry.data.id) {
    case "our-story":
      return "AboutPage";

    case "contact":
      return "ContactPage";

    case "blog":
    case "products":
      return "CollectionPage";

    default:
      return "WebPage";
  }
}

export function createWebPageSchema(entry: ContentEntry) {
  const url = getContentUrl(entry);

  return {
    "@type": resolveWebPageType(entry),
    "@id": `${url}#webpage`,
    url,
    name: entry.data.seo.title,
    description: entry.data.seo.description,
    inLanguage: entry.locale,

    isPartOf: {
      "@id": getSeoConfig().websiteId,
    },

    ...(entry.kind === "page" &&
      entry.data.modifiedAt && {
        dateModified: entry.data.modifiedAt,
      }),

    ...(entry.kind === "article" && {
      datePublished: entry.data.publishedAt,
      dateModified: entry.data.modifiedAt,
    }),
  };
}
