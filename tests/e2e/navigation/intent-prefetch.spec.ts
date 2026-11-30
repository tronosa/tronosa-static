import {
  expect,
  test,
  type Locator,
  type Page,
  type Request,
} from "@playwright/test";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import { footerGroups } from "@/components/navigation/Footer/footer.config";

import { locales } from "@/i18n/config";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const PREFETCH_TIMEOUT_MS = 10_000;

const OBSERVATION_WINDOW_MS = 1_500;

const items: readonly NavigationItemConfig[] = navigationItems;

const routes = getBuiltContentTestRoutes();

function normalize(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function isPrefetchRequest(request: Request): boolean {
  const headers = request.headers();

  return (
    headers.rsc === "1" &&
    (headers["next-router-prefetch"] === "1" ||
      headers["next-router-segment-prefetch"] !== undefined)
  );
}

function isRoutePrefetch(request: Request, destination: URL): boolean {
  const url = new URL(request.url());

  return (
    isPrefetchRequest(request) &&
    url.origin === destination.origin &&
    normalize(url.pathname) === normalize(destination.pathname)
  );
}

function observePrefetchRequests(page: Page): Request[] {
  const requests: Request[] = [];

  page.on("request", (request) => {
    if (isPrefetchRequest(request)) {
      requests.push(request);
    }
  });

  return requests;
}

function getLink(container: Locator, pathname: string): Locator {
  const path = normalize(pathname);

  return container
    .locator(
      path === "/" ? 'a[href="/"]' : `a[href="${path}"], a[href="${path}/"]`,
    )
    .filter({ visible: true });
}

async function getDestination(
  link: Locator,
  expectedPathname: string,
): Promise<URL> {
  await expect(link).toHaveCount(1);

  await expect(link).toBeVisible();

  const href = await link.evaluate(
    (element: HTMLAnchorElement) => element.href,
  );

  const destination = new URL(href);

  expect(normalize(destination.pathname)).toBe(normalize(expectedPathname));

  return destination;
}

async function visit(page: Page, pathname: string) {
  const response = await page.goto(pathname, {
    waitUntil: "load",
  });

  expect(response?.status()).toBe(200);
}

test.describe("Navigation intent prefetch", () => {
  test.use({
    viewport: {
      width: 1440,
      height: 900,
    },
  });

  for (const locale of locales) {
    const localePages = routes.filter(
      (route) => route.locale === locale && route.kind === "page",
    );

    const home = localePages.find((route) => route.id === "home");

    if (!home) {
      throw new Error(`Missing homepage for ${locale}`);
    }

    const destinations = items.flatMap((item) => {
      const links = item.kind === "group" ? item.children : [item];

      return links.flatMap((link) => {
        const route = localePages.find(
          (entry) => entry.id === link.id && entry.id !== home.id,
        );

        if (!route) {
          return [];
        }

        return [
          {
            pathname: route.pathname,
            id: route.id,
            groupId: item.kind === "group" ? item.id : undefined,
          },
        ];
      });
    });

    const footerIds = new Set<string>(
      footerGroups.flatMap((group) => group.pages.map((entry) => entry.id)),
    );

    const footerDestinations = localePages.filter(
      (route) => route.id !== home.id && footerIds.has(route.id),
    );

    test.describe(locale, () => {
      test("does not prefetch during initial load", async ({ page }) => {
        const requests = observePrefetchRequests(page);

        await visit(page, home.pathname);

        await expect(page.getByRole("banner")).toBeVisible();

        await page.waitForTimeout(OBSERVATION_WINDOW_MS);

        expect(requests.map((request) => request.url())).toEqual([]);
      });

      test("does not prefetch when scrolling to the footer", async ({
        page,
      }) => {
        const requests = observePrefetchRequests(page);

        await visit(page, home.pathname);

        await page.getByRole("contentinfo").scrollIntoViewIfNeeded();

        await page.waitForTimeout(OBSERVATION_WINDOW_MS);

        expect(requests.map((request) => request.url())).toEqual([]);
      });

      for (const item of items) {
        if (item.kind !== "group") {
          continue;
        }

        const available = destinations.some(
          (destination) => destination.groupId === item.id,
        );

        if (!available) {
          continue;
        }

        test(`opening ${item.id} does not prefetch its destinations`, async ({
          page,
        }) => {
          const requests = observePrefetchRequests(page);

          await visit(page, home.pathname);

          const trigger = page.locator(
            `[data-desktop-navigation] button[data-navigation-group="${item.id}"]`,
          );

          await trigger.hover();

          await expect(trigger).toHaveAttribute("aria-expanded", "true");

          await page.waitForTimeout(OBSERVATION_WINDOW_MS);

          expect(requests.map((request) => request.url())).toEqual([]);
        });
      }

      for (const destination of destinations) {
        for (const intent of ["hover", "focus"] as const) {
          test(`prefetches ${destination.id} on ${intent}`, async ({
            page,
          }) => {
            await visit(page, home.pathname);

            const navigation = page.locator("[data-desktop-navigation]");

            if (destination.groupId) {
              const trigger = navigation.locator(
                `button[data-navigation-group="${destination.groupId}"]`,
              );

              await trigger.hover();

              await expect(trigger).toHaveAttribute("aria-expanded", "true");
            }

            const link = getLink(navigation, destination.pathname);

            const url = await getDestination(link, destination.pathname);

            const [request] = await Promise.all([
              page.waitForRequest(
                (candidate) => isRoutePrefetch(candidate, url),
                {
                  timeout: PREFETCH_TIMEOUT_MS,
                },
              ),

              intent === "hover" ? link.hover() : link.focus(),
            ]);

            expect(isPrefetchRequest(request)).toBe(true);

            if (intent === "focus") {
              await expect(link).toBeFocused();
            }

            await link.click();

            await expect
              .poll(() => normalize(new URL(page.url()).pathname))
              .toBe(normalize(destination.pathname));
          });
        }
      }

      for (const destination of footerDestinations) {
        test(`does not prefetch footer destination ${destination.id}`, async ({
          page,
        }) => {
          const requests = observePrefetchRequests(page);

          await visit(page, home.pathname);

          const footer = page.locator("footer [data-footer-navigation]");

          const link = getLink(footer, destination.pathname);

          await link.scrollIntoViewIfNeeded();

          const url = await getDestination(link, destination.pathname);

          await link.hover();

          await link.focus();

          await expect(link).toBeFocused();

          await page.waitForTimeout(OBSERVATION_WINDOW_MS);

          expect(
            requests
              .filter((request) => isRoutePrefetch(request, url))
              .map((request) => request.url()),
          ).toEqual([]);
        });
      }
    });
  }
});
