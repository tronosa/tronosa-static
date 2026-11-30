import "server-only";

import { getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/config";

import { getContentHref } from "@/lib/content/content-paths";
import { getPublishedContent } from "@/lib/content/registry";

import { navigationItems } from "./navigation.config";

import type {
  NavigationItemConfig,
  NavigationLinkConfig,
  ResolvedNavigationItem,
  ResolvedNavigationLink,
} from "./navigation.types";

export async function getNavigationItems(
  locale: Locale,
): Promise<ResolvedNavigationItem[]> {
  const t = await getTranslations({
    locale,
    namespace: "Navigation",
  });

  const entries = getPublishedContent()
    .filter((entry) => entry.locale === locale)
    .map((entry) => ({
      kind: entry.kind,
      id: entry.data.id,
      href: getContentHref(entry),
    }));

  const pages = new Map(
    entries
      .filter((entry) => entry.kind === "page")
      .map((entry) => [entry.id, entry]),
  );

  function resolveLink(
    config: NavigationLinkConfig,
  ): ResolvedNavigationLink | undefined {
    const target = pages.get(config.id);

    if (!target) {
      return undefined;
    }

    const relatedPaths =
      target.href === "/"
        ? []
        : entries
            .filter((entry) => entry.href.startsWith(`${target.href}/`))
            .map((entry) => entry.href);

    return {
      id: config.id,
      href: target.href,
      relatedPaths,
      label: t(config.translationKey),
      placement: config.placement ?? "default",

      ...(config.descriptionKey
        ? {
            description: t(`${config.descriptionKey}Description`),
          }
        : {}),

      ...(config.icon
        ? {
            icon: config.icon,
          }
        : {}),
    };
  }

  function resolveItem(config: NavigationItemConfig): ResolvedNavigationItem[] {
    if (config.kind === "link") {
      const link = resolveLink(config);

      if (!link) {
        return [];
      }

      return [
        {
          ...link,
          kind: "link",
          emphasis: config.emphasis ?? "default",
        },
      ];
    }

    const children = config.children.flatMap((child) => {
      const link = resolveLink(child);

      return link ? [link] : [];
    });

    if (children.length === 0) {
      return [];
    }

    return [
      {
        kind: "group",
        id: config.id,
        label: t(config.translationKey),
        children,
      },
    ];
  }

  return navigationItems.flatMap(resolveItem);
}
