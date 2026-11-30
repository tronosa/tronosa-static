import "server-only";

import type { Locale } from "@/i18n/config";

import { getEnvironment } from "@/lib/environment";
import { getContentHref } from "@/lib/content/content-paths";
import { getPublishedContent } from "@/lib/content/registry";

import type { EditorialLinkItem, ResolvedEditorialLinkItem } from "./types";

export function resolveEditorialLinks(
  items: readonly EditorialLinkItem[],
  locale: Locale,
): ResolvedEditorialLinkItem[] {
  const { isProduction } = getEnvironment();

  const paths = new Map<string, string>();

  for (const entry of getPublishedContent()) {
    if (entry.kind !== "page" || entry.locale !== locale) {
      continue;
    }

    paths.set(entry.data.id, getContentHref(entry));
  }

  return items.flatMap<ResolvedEditorialLinkItem>((item) => {
    const href = paths.get(item.pageId);

    if (href !== undefined) {
      return [{ ...item, href }];
    }

    if (isProduction) {
      return [];
    }

    return [{ ...item, href: null }];
  });
}
