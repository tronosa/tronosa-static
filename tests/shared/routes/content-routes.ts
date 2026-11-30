import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  filterPublishedContent,
  loadContentRegistry,
} from "@/lib/content/content-loader";

import { locales } from "@/i18n/config";

import { getContentHref } from "@/lib/content/content-paths";

import { getContentPath } from "@/lib/seo/urls";

import type { ContentTestRoute } from "./types";

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function getContentTestRoutes(): ContentTestRoute[] {
  const entries = filterPublishedContent(loadContentRegistry());

  const routes = entries.map((entry): ContentTestRoute => ({
    kind: entry.kind,
    id: entry.data.id,
    locale: entry.locale,
    pathname: getContentPath(entry),
    expectedStatus: 200,
  }));

  if (routes.length === 0) {
    throw new Error(
      "Test route discovery failed: no published content was found.",
    );
  }

  for (const locale of locales) {
    const homeRoutes = routes.filter(
      (route) =>
        route.kind === "page" && route.id === "home" && route.locale === locale,
    );

    if (homeRoutes.length !== 1) {
      throw new Error(
        `Expected exactly one home route for locale "${locale}".`,
      );
    }
  }

  return routes;
}

type PrerenderManifest = {
  routes: Record<string, unknown>;
};

export function getBuiltContentTestRoutes(): ContentTestRoute[] {
  const manifestPath = resolve(
    process.cwd(),
    ".next",
    "prerender-manifest.json",
  );

  let manifest: PrerenderManifest;

  try {
    manifest = JSON.parse(
      readFileSync(manifestPath, "utf8"),
    ) as PrerenderManifest;
  } catch (error) {
    throw new Error(
      "Build route discovery failed. Run pnpm build:test first.",
      { cause: error },
    );
  }

  if (
    !manifest.routes ||
    typeof manifest.routes !== "object" ||
    Array.isArray(manifest.routes)
  ) {
    throw new Error("Invalid Next.js prerender manifest.");
  }

  const routes = getContentTestRoutes();

  const entries = filterPublishedContent(loadContentRegistry());

  const expectedPaths = new Set(
    entries.map((entry) => {
      const href = getContentHref(entry);

      return normalizePathname(`/${entry.locale}${href}`);
    }),
  );

  const localePrefixes = locales.map((locale) => `/${locale}`);

  const generatedPaths = new Set(
    Object.keys(manifest.routes)
      .map(normalizePathname)
      .filter((pathname) =>
        localePrefixes.some(
          (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
        ),
      ),
  );

  const missing = [...expectedPaths].filter(
    (pathname) => !generatedPaths.has(pathname),
  );

  const unexpected = [...generatedPaths].filter(
    (pathname) => !expectedPaths.has(pathname),
  );

  if (missing.length || unexpected.length) {
    throw new Error(
      [
        "Content registry and Next.js build do not match.",
        `Missing routes: ${missing.join(", ") || "none"}`,
        `Unexpected routes: ${unexpected.join(", ") || "none"}`,
      ].join("\n"),
    );
  }

  return routes;
}
