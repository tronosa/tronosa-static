import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import { getLocalePrefix, locales, type Locale } from "@/i18n/config";

import {
  getBuiltContentTestRoutes,
  getNegativeTestRoutes,
  type ContentTestRoute,
} from "../../shared/routes";

type Dictionary = {
  Header: {
    mobileMenu: {
      openLabel: string;
    };
  };
};

type Destination = {
  id: string;
  pathname: string;
  groupId?: string;
};

type CurrentExpectation = {
  destination: Destination;
  current: "page" | "location";
};

type NavigationMode = "desktop" | "mobile";

const items: readonly NavigationItemConfig[] = navigationItems;

const contentRoutes = getBuiltContentTestRoutes();

const negativeRoutes = getNegativeTestRoutes(contentRoutes);

function normalize(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function readDictionary(locale: Locale): Dictionary {
  return JSON.parse(
    readFileSync(
      resolve(process.cwd(), "src/dictionaries", `${locale}.json`),
      "utf8",
    ),
  ) as Dictionary;
}

function getDestinations(locale: Locale): Destination[] {
  const destinations: Destination[] = [];

  for (const item of items) {
    const children = item.kind === "group" ? item.children : [item];

    for (const child of children) {
      const route = contentRoutes.find(
        (entry) =>
          entry.kind === "page" &&
          entry.id === child.id &&
          entry.locale === locale,
      );

      if (!route) {
        continue;
      }

      destinations.push({
        id: child.id,
        pathname: normalize(route.pathname),
        ...(item.kind === "group" ? { groupId: item.id } : {}),
      });
    }
  }

  return destinations;
}

function getLocalPath(locale: Locale, pathname: string): string {
  const prefix = getLocalePrefix(locale);

  const path = normalize(pathname);

  if (!prefix) {
    return path;
  }

  if (path === prefix) {
    return "/";
  }

  if (path.startsWith(`${prefix}/`)) {
    return path.slice(prefix.length);
  }

  return path;
}

function getExpectedCurrent(
  route: ContentTestRoute,
  destinations: readonly Destination[],
): CurrentExpectation | undefined {
  const pathname = normalize(route.pathname);

  const exact = destinations.find(
    (destination) => destination.pathname === pathname,
  );

  if (exact) {
    return {
      destination: exact,
      current: "page",
    };
  }

  const currentPath = getLocalPath(route.locale, pathname);

  const parent = destinations
    .filter((destination) => {
      const parentPath = getLocalPath(route.locale, destination.pathname);

      return parentPath !== "/" && currentPath.startsWith(`${parentPath}/`);
    })
    .sort((left, right) => right.pathname.length - left.pathname.length)[0];

  return parent
    ? {
        destination: parent,
        current: "location",
      }
    : undefined;
}

function getHome(locale: Locale): ContentTestRoute {
  const route = contentRoutes.find(
    (entry) =>
      entry.kind === "page" && entry.locale === locale && entry.id === "home",
  );

  if (!route) {
    throw new Error(`Missing home route for ${locale}`);
  }

  return route;
}

async function visit(page: Page, pathname: string, status = 200) {
  const response = await page.goto(pathname);

  expect(response?.status()).toBe(status);
}

function getDesktopNavigation(page: Page): Locator {
  return page.locator("[data-desktop-navigation]");
}

async function getNavigation(
  page: Page,
  locale: Locale,
  mode: NavigationMode,
): Promise<Locator> {
  if (mode === "desktop") {
    const navigation = getDesktopNavigation(page);

    await expect(navigation).toBeVisible();

    return navigation;
  }

  const dictionary = readDictionary(locale);

  await page
    .getByRole("button", {
      name: dictionary.Header.mobileMenu.openLabel,
      exact: true,
    })
    .click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  const navigation = dialog.getByRole("navigation");

  await expect(navigation).toBeVisible();

  return navigation;
}

function getGroupTrigger(navigation: Locator, groupId: string): Locator {
  return navigation.locator(`button[data-navigation-group="${groupId}"]`);
}

function getDestinationLink(
  navigation: Locator,
  destination: Destination,
): Locator {
  const pathname = destination.pathname;

  const selector =
    pathname === "/"
      ? 'a[href="/"]'
      : `a[href="${pathname}"], a[href="${pathname}/"]`;

  return navigation.locator(selector).filter({
    visible: true,
  });
}

async function revealDestination(
  navigation: Locator,
  destination: Destination,
  mode: NavigationMode,
): Promise<Locator> {
  if (destination.groupId) {
    const trigger = getGroupTrigger(navigation, destination.groupId);

    await expect(trigger).toBeVisible();

    if ((await trigger.getAttribute("aria-expanded")) !== "true") {
      if (mode === "desktop") {
        await trigger.hover();
      } else {
        await trigger.click();
      }
    }

    await expect(trigger).toHaveAttribute("aria-expanded", "true");
  }

  const link = getDestinationLink(navigation, destination);

  await expect(link).toHaveCount(1);

  await expect(link).toBeVisible();

  return link;
}

async function expectCurrentState(
  navigation: Locator,
  expectation: CurrentExpectation | undefined,
  mode: NavigationMode,
) {
  if (!expectation) {
    await expect(navigation.locator("a[aria-current]")).toHaveCount(0);

    return;
  }

  const link = await revealDestination(
    navigation,
    expectation.destination,
    mode,
  );

  await expect(link).toHaveAttribute("aria-current", expectation.current);

  await expect(
    navigation.locator("a[aria-current]").filter({
      visible: true,
    }),
  ).toHaveCount(1);
}

async function expectPathname(page: Page, pathname: string) {
  await expect
    .poll(() => normalize(new URL(page.url()).pathname))
    .toBe(normalize(pathname));
}

test.describe("Navigation accessibility @a11y", () => {
  for (const mode of ["desktop", "mobile"] as const) {
    test.describe(mode, () => {
      test.use({
        viewport:
          mode === "desktop"
            ? { width: 1440, height: 900 }
            : { width: 390, height: 844 },

        isMobile: mode === "mobile",
        hasTouch: mode === "mobile",
      });

      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({
          reducedMotion: "reduce",
        });
      });

      for (const locale of locales) {
        const destinations = getDestinations(locale);

        const home = getHome(locale);

        const routes = contentRoutes.filter((route) => route.locale === locale);

        const availableGroups = items.filter(
          (item) =>
            item.kind === "group" &&
            destinations.some((destination) => destination.groupId === item.id),
        );

        for (const route of routes) {
          test(`resolves current navigation on ${route.pathname}`, async ({
            page,
          }) => {
            await visit(page, route.pathname, route.expectedStatus);

            const navigation = await getNavigation(page, locale, mode);

            await expect(navigation).toHaveAccessibleName(/\S/);

            await expectCurrentState(
              navigation,
              getExpectedCurrent(route, destinations),
              mode,
            );
          });
        }

        for (const destination of destinations) {
          test(`renders and navigates to ${locale}/${destination.id}`, async ({
            page,
          }) => {
            await visit(page, home.pathname);

            const navigation = await getNavigation(page, locale, mode);

            const link = await revealDestination(navigation, destination, mode);

            await expect(link).toHaveAccessibleName(/\S/);

            await link.click();

            await expectPathname(page, destination.pathname);

            if (mode === "mobile") {
              await expect(page.getByRole("dialog")).toBeHidden();
            }

            const updatedNavigation = await getNavigation(page, locale, mode);

            await expectCurrentState(
              updatedNavigation,
              {
                destination,
                current: "page",
              },
              mode,
            );

            if (mode === "mobile") {
              await page.keyboard.press("Escape");
            }

            await page.goBack();

            await expectPathname(page, home.pathname);

            const restoredNavigation = await getNavigation(page, locale, mode);

            await expectCurrentState(
              restoredNavigation,
              getExpectedCurrent(home, destinations),
              mode,
            );
          });

          test(`preserves active state with query and fragment: ${locale}/${destination.id}`, async ({
            page,
          }) => {
            await visit(
              page,
              `${destination.pathname}?source=test#main-content`,
            );

            const navigation = await getNavigation(page, locale, mode);

            await expectCurrentState(
              navigation,
              {
                destination,
                current: "page",
              },
              mode,
            );
          });
        }

        test(`renders only available groups in ${locale}`, async ({ page }) => {
          await visit(page, home.pathname);

          const navigation = await getNavigation(page, locale, mode);

          const triggers = navigation.locator("button[data-navigation-group]");

          await expect(triggers).toHaveCount(availableGroups.length);

          const groupIds = await triggers.evaluateAll((elements) =>
            elements.map((element) =>
              element.getAttribute("data-navigation-group"),
            ),
          );

          expect(groupIds).toEqual(availableGroups.map((group) => group.id));
        });

        for (const route of negativeRoutes.filter(
          (entry) => entry.locale === locale,
        )) {
          test(`does not activate navigation on ${route.pathname}`, async ({
            page,
          }) => {
            await visit(page, route.pathname, route.expectedStatus);

            const navigation = await getNavigation(page, locale, mode);

            await expectCurrentState(navigation, undefined, mode);

            for (const group of availableGroups) {
              const destination = destinations.find(
                (entry) => entry.groupId === group.id,
              );

              if (!destination) {
                continue;
              }

              await revealDestination(navigation, destination, mode);

              await expect(
                navigation.locator("a[aria-current]").filter({ visible: true }),
              ).toHaveCount(0);
            }
          });
        }
      }
    });
  }
});
