import { expect, test, type Page } from "@playwright/test";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import {
  footerGroups,
  footerLegalPages,
} from "@/components/navigation/Footer/footer.config";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const items: readonly NavigationItemConfig[] = navigationItems;

const routes = getBuiltContentTestRoutes();

const navigationIds = new Set(
  items.flatMap((item) =>
    item.kind === "group" ? item.children.map((child) => child.id) : [item.id],
  ),
);

const footerIds = new Set<string>([
  ...footerGroups.flatMap((group) => group.pages.map((page) => page.id)),
  ...footerLegalPages.map((page) => page.id),
]);

const expectedDestinationIds = new Set([...navigationIds, ...footerIds]);

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

async function getServerRenderedNavigationPaths(page: Page): Promise<string[]> {
  const paths = await page
    .locator("header a[href], footer a[href]")
    .evaluateAll((elements) => {
      return elements.flatMap((element) => {
        if (!(element instanceof HTMLAnchorElement)) {
          return [];
        }

        const href = element.getAttribute("href");

        if (!href || href.startsWith("#")) {
          return [];
        }

        const url = new URL(href, document.baseURI);

        if (url.origin !== window.location.origin) {
          return [];
        }

        if (url.protocol !== "http:" && url.protocol !== "https:") {
          return [];
        }

        return [url.pathname];
      });
    });

  return [...new Set(paths.map(normalizePathname))];
}

async function getVisibleNavigationPaths(page: Page): Promise<string[]> {
  const links = page
    .locator("header a[href], footer a[href]")
    .filter({ visible: true });

  const paths = await links.evaluateAll((elements) => {
    return elements.flatMap((element) => {
      if (!(element instanceof HTMLAnchorElement)) {
        return [];
      }

      const href = element.getAttribute("href");

      if (!href || href.startsWith("#")) {
        return [];
      }

      const url = new URL(href, document.baseURI);

      if (url.origin !== window.location.origin) {
        return [];
      }

      return [url.pathname];
    });
  });

  return [...new Set(paths.map(normalizePathname))];
}

function getExpectedPaths(locale: (typeof routes)[number]["locale"]): string[] {
  return routes
    .filter(
      (route) =>
        route.kind === "page" &&
        route.locale === locale &&
        (route.id === "home" || expectedDestinationIds.has(route.id)),
    )
    .map((route) => normalizePathname(route.pathname));
}

const validBuiltPaths = new Set(
  routes.map((route) => normalizePathname(route.pathname)),
);

test.describe("Navigation SEO and progressive enhancement @seo @navigation", () => {
  test.use({
    javaScriptEnabled: false,

    viewport: {
      width: 1440,
      height: 900,
    },
  });

  for (const route of routes) {
    test.describe(`${route.locale} | ${route.pathname}`, () => {
      test("renders every available navigation destination without JavaScript", async ({
        page,
      }) => {
        const response = await page.goto(route.pathname);

        expect(response?.status()).toBe(200);

        const renderedPaths = await getServerRenderedNavigationPaths(page);

        const expectedPaths = getExpectedPaths(route.locale);

        const missingPaths = expectedPaths.filter(
          (pathname) => !renderedPaths.includes(pathname),
        );

        expect(
          missingPaths,
          `Missing server-rendered navigation destinations on ${route.pathname}`,
        ).toEqual([]);
      });

      test("renders navigation links pointing to generated content", async ({
        page,
      }) => {
        const response = await page.goto(route.pathname);

        expect(response?.status()).toBe(200);

        const renderedPaths = await getServerRenderedNavigationPaths(page);

        const invalidPaths = renderedPaths.filter(
          (pathname) => !validBuiltPaths.has(pathname),
        );

        expect(
          invalidPaths,
          `Navigation links outside generated content on ${route.pathname}`,
        ).toEqual([]);
      });

      test("keeps navigation destinations accessible on desktop without JavaScript", async ({
        page,
      }) => {
        const response = await page.goto(route.pathname);

        expect(response?.status()).toBe(200);

        const visiblePaths = await getVisibleNavigationPaths(page);

        const expectedPaths = getExpectedPaths(route.locale);

        const missingPaths = expectedPaths.filter(
          (pathname) => !visiblePaths.includes(pathname),
        );

        expect(
          missingPaths,
          `Unavailable desktop navigation destinations without JavaScript on ${route.pathname}`,
        ).toEqual([]);
      });

      test("uses accessible names for visible navigation links", async ({
        page,
      }) => {
        const response = await page.goto(route.pathname);

        expect(response?.status()).toBe(200);

        const links = page
          .locator("header a[href], footer a[href]")
          .filter({ visible: true });

        expect(await links.count()).toBeGreaterThan(0);

        for (const link of await links.all()) {
          await expect(link).toHaveAccessibleName(/\S/);
        }
      });
    });
  }

  test.describe("Mobile progressive enhancement", () => {
    test.use({
      viewport: {
        width: 390,
        height: 844,
      },

      isMobile: true,
      hasTouch: true,
    });

    for (const route of routes) {
      test(`${route.locale} | exposes navigation destinations without JavaScript on ${route.pathname}`, async ({
        page,
      }) => {
        const response = await page.goto(route.pathname);

        expect(response?.status()).toBe(200);

        const visiblePaths = await getVisibleNavigationPaths(page);

        const expectedPaths = getExpectedPaths(route.locale);

        const missingPaths = expectedPaths.filter(
          (pathname) => !visiblePaths.includes(pathname),
        );

        expect(
          missingPaths,
          `Unavailable mobile navigation destinations without JavaScript on ${route.pathname}`,
        ).toEqual([]);
      });
    }
  });
});
