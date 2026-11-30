import type {
  ResolvedNavigationItem,
  ResolvedNavigationLink,
} from "./navigation.types";

export type NavigationCurrent = "page" | "location" | undefined;

interface NavigationCurrentOptions {
  pathname: string;
  href: string;
  relatedPaths?: readonly string[];
}

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function getNavigationCurrent({
  pathname,
  href,
  relatedPaths = [],
}: NavigationCurrentOptions): NavigationCurrent {
  const currentPath = normalizePathname(pathname);
  const targetPath = normalizePathname(href);

  if (currentPath === targetPath) {
    return "page";
  }

  const isRelatedPath = relatedPaths.some(
    (path) => normalizePathname(path) === currentPath,
  );

  return isRelatedPath ? "location" : undefined;
}

export function getNavigationLinks(
  items: readonly ResolvedNavigationItem[],
): ResolvedNavigationLink[] {
  return items.flatMap((item) =>
    item.kind === "group" ? [...item.children] : [item],
  );
}

export function getCurrentNavigationLink(
  pathname: string,
  items: readonly ResolvedNavigationItem[],
): ResolvedNavigationLink | undefined {
  const links = getNavigationLinks(items);
  const currentPath = normalizePathname(pathname);

  const exactMatch = links.find(
    (link) => normalizePathname(link.href) === currentPath,
  );

  if (exactMatch) {
    return exactMatch;
  }

  return links
    .filter(
      (link) =>
        getNavigationCurrent({
          pathname,
          href: link.href,
          relatedPaths: link.relatedPaths,
        }) === "location",
    )
    .sort(
      (left, right) =>
        normalizePathname(right.href).length -
        normalizePathname(left.href).length,
    )[0];
}

export function isNavigationItemActive(
  item: ResolvedNavigationItem,
  currentLinkId: string | undefined,
): boolean {
  if (!currentLinkId) {
    return false;
  }

  if (item.kind === "link") {
    return item.id === currentLinkId;
  }

  return item.children.some((child) => child.id === currentLinkId);
}
