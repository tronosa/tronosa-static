import { expect, test, type Locator, type Page } from "@playwright/test";

import type { Locale } from "@/i18n/config";

import { navigationItems } from "@/components/navigation/navigation.config";

import srCyrl from "@/dictionaries/sr-Cyrl.json";
import srLatn from "@/dictionaries/sr-Latn.json";
import en from "@/dictionaries/en.json";

import {
  getContentTestRoutes,
  getNegativeTestRoutes,
} from "../../shared/routes";

type CurrentValue = "page" | "location";

type NavigationPageId = (typeof navigationItems)[number]["id"];

type NavigationExpectation = {
  label: string;
  pathname: string;
  current: CurrentValue;
} | null;

type NavigationDestination = {
  id: NavigationPageId;
  label: string;
  pathname: string;
};

const DICTIONARIES = {
  "sr-Cyrl": srCyrl,
  "sr-Latn": srLatn,
  en,
} as const satisfies Record<
  Locale,
  {
    Navigation: Record<string, string>;
    Header: {
      mobileMenu: {
        openLabel: string;
      };
    };
  }
>;

const contentRoutes = getContentTestRoutes();

const negativeRoutes = getNegativeTestRoutes(contentRoutes);

type ContentRoute = (typeof contentRoutes)[number];

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function getNavigationLabel(locale: Locale, translationKey: string): string {
  const translations: Record<string, string> = DICTIONARIES[locale].Navigation;

  const label = translations[translationKey];

  if (!label?.trim()) {
    throw new Error(
      `Missing navigation translation "${translationKey}" for locale "${locale}".`,
    );
  }

  return label;
}

function getNavigationDestinations(locale: Locale): NavigationDestination[] {
  return navigationItems.flatMap((item) => {
    const route = contentRoutes.find(
      (entry) =>
        entry.kind === "page" &&
        entry.id === item.id &&
        entry.locale === locale,
    );

    if (!route) {
      return [];
    }

    return [
      {
        id: item.id,
        label: getNavigationLabel(locale, item.translationKey),
        pathname: normalizePathname(route.pathname),
      },
    ];
  });
}

const navigationDestinations = {
  "sr-Cyrl": getNavigationDestinations("sr-Cyrl"),
  "sr-Latn": getNavigationDestinations("sr-Latn"),
  en: getNavigationDestinations("en"),
} satisfies Record<Locale, NavigationDestination[]>;

function isDescendantPath(pathname: string, parentPathname: string): boolean {
  const current = normalizePathname(pathname);
  const parent = normalizePathname(parentPathname);

  if (parent === "/" || current === parent) {
    return false;
  }

  return current.startsWith(`${parent}/`);
}

function getExpectedNavigation(route: ContentRoute): NavigationExpectation {
  const destinations = navigationDestinations[route.locale];

  const pathname = normalizePathname(route.pathname);

  const exactDestination = destinations.find(
    (destination) => destination.pathname === pathname,
  );

  if (exactDestination) {
    return {
      label: exactDestination.label,
      pathname: exactDestination.pathname,
      current: "page",
    };
  }

  const parentDestination = destinations
    .filter(
      (destination) =>
        destination.id !== "home" &&
        isDescendantPath(pathname, destination.pathname),
    )
    .sort((left, right) => right.pathname.length - left.pathname.length)[0];

  if (parentDestination) {
    return {
      label: parentDestination.label,
      pathname: parentDestination.pathname,
      current: "location",
    };
  }

  return null;
}

const navigationScenarios = contentRoutes.map((route) => ({
  ...route,
  navigation: getExpectedNavigation(route),
}));

function getRequiredPageRoute(id: string, locale: Locale): ContentRoute {
  const routes = contentRoutes.filter(
    (entry) =>
      entry.kind === "page" && entry.id === id && entry.locale === locale,
  );

  if (routes.length !== 1) {
    throw new Error(
      `Expected exactly one page "${id}" for locale "${locale}", received ${routes.length}.`,
    );
  }

  const route = routes[0];

  if (!route) {
    throw new Error(`Missing page "${id}" for locale "${locale}".`);
  }

  return route;
}

function getRequiredNavigationDestination(
  id: NavigationPageId,
  locale: Locale,
): NavigationDestination {
  const destination = navigationDestinations[locale].find(
    (entry) => entry.id === id,
  );

  if (!destination) {
    throw new Error(
      `Missing navigation destination "${id}" for locale "${locale}".`,
    );
  }

  return destination;
}

const englishHome = getRequiredPageRoute("home", "en");

const englishOurStory = getRequiredPageRoute("our-story", "en");

const englishProducts = getRequiredPageRoute("products", "en");

const englishBlog = getRequiredPageRoute("blog", "en");

const englishHomeNavigation = getRequiredNavigationDestination("home", "en");

const englishOurStoryNavigation = getRequiredNavigationDestination(
  "our-story",
  "en",
);

const englishProductsNavigation = getRequiredNavigationDestination(
  "products",
  "en",
);

const englishBlogNavigation = getRequiredNavigationDestination("blog", "en");

async function navigateToRoute(
  page: Page,
  pathname: string,
  expectedStatus = 200,
) {
  const response = await page.goto(pathname);

  expect(response?.status()).toBe(expectedStatus);
}

function getDesktopNavigation(page: Page): Locator {
  return page.locator("[data-site-header]").getByRole("navigation");
}

async function openMobileNavigation(
  page: Page,
  locale: Locale,
): Promise<Locator> {
  const menuLabel = DICTIONARIES[locale].Header.mobileMenu.openLabel;

  await page
    .getByRole("button", {
      name: menuLabel,
      exact: true,
    })
    .click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  return dialog.getByRole("navigation");
}

function getNavigationLink(
  navigation: Locator,
  destination: NavigationDestination,
): Locator {
  return navigation.getByRole("link", {
    name: destination.label,
    exact: true,
  });
}

async function expectCurrentNavigation(
  navigation: Locator,
  destination: {
    label: string;
    pathname: string;
  },
  current: CurrentValue,
) {
  await expect(navigation).toHaveCount(1);

  const activeLinks = navigation.locator("a[aria-current]");

  await expect(activeLinks).toHaveCount(1);

  const activeLink = navigation.getByRole("link", {
    name: destination.label,
    exact: true,
  });

  await expect(activeLink).toHaveCount(1);

  await expect(activeLink).toHaveAttribute("aria-current", current);

  const actualPathname = await activeLink.evaluate(
    (element: HTMLAnchorElement) => new URL(element.href).pathname,
  );

  expect(normalizePathname(actualPathname)).toBe(
    normalizePathname(destination.pathname),
  );

  const inactiveLinks = navigation.locator("a:not([aria-current])");

  const totalLinks = await navigation.getByRole("link").count();

  await expect(inactiveLinks).toHaveCount(totalLinks - 1);
}

async function expectNoCurrentNavigation(navigation: Locator) {
  await expect(navigation).toHaveCount(1);

  await expect(navigation.getByRole("link").first()).toBeVisible();

  await expect(navigation.locator("a[aria-current]")).toHaveCount(0);
}

async function expectNavigationState(
  navigation: Locator,
  expectation: NavigationExpectation,
) {
  if (!expectation) {
    await expectNoCurrentNavigation(navigation);

    return;
  }

  await expectCurrentNavigation(navigation, expectation, expectation.current);
}

test.describe("Navigation accessibility @a11y", () => {
  test.describe("Desktop navigation", () => {
    test.use({
      viewport: {
        width: 1440,
        height: 900,
      },
    });

    for (const scenario of navigationScenarios) {
      test(`identifies current navigation on ${scenario.pathname}`, async ({
        page,
      }) => {
        await navigateToRoute(page, scenario.pathname, scenario.expectedStatus);

        await expectNavigationState(
          getDesktopNavigation(page),
          scenario.navigation,
        );
      });
    }

    for (const route of negativeRoutes) {
      test(`does not activate navigation on ${route.pathname}`, async ({
        page,
      }) => {
        await navigateToRoute(page, route.pathname, route.expectedStatus);

        await expectNoCurrentNavigation(getDesktopNavigation(page));
      });
    }

    test("updates the current link after client-side navigation", async ({
      page,
    }) => {
      await navigateToRoute(
        page,
        englishHome.pathname,
        englishHome.expectedStatus,
      );

      const navigation = getDesktopNavigation(page);

      await expectCurrentNavigation(navigation, englishHomeNavigation, "page");

      await getNavigationLink(navigation, englishOurStoryNavigation).click();

      await expect(page).toHaveURL(englishOurStory.pathname);

      await expectCurrentNavigation(
        navigation,
        englishOurStoryNavigation,
        "page",
      );

      await getNavigationLink(navigation, englishBlogNavigation).click();

      await expect(page).toHaveURL(englishBlog.pathname);

      await expectCurrentNavigation(navigation, englishBlogNavigation, "page");
    });

    test("updates the current link after browser back navigation", async ({
      page,
    }) => {
      await navigateToRoute(
        page,
        englishHome.pathname,
        englishHome.expectedStatus,
      );

      const navigation = getDesktopNavigation(page);

      await getNavigationLink(navigation, englishProductsNavigation).click();

      await expect(page).toHaveURL(englishProducts.pathname);

      await expectCurrentNavigation(
        navigation,
        englishProductsNavigation,
        "page",
      );

      await page.goBack();

      await expect(page).toHaveURL(englishHome.pathname);

      await expectCurrentNavigation(navigation, englishHomeNavigation, "page");
    });

    test("preserves active navigation with query parameters", async ({
      page,
    }) => {
      await navigateToRoute(
        page,
        `${englishProducts.pathname}?source=test`,
        englishProducts.expectedStatus,
      );

      await expectCurrentNavigation(
        getDesktopNavigation(page),
        englishProductsNavigation,
        "page",
      );
    });

    test("preserves active navigation with a URL fragment", async ({
      page,
    }) => {
      await navigateToRoute(
        page,
        `${englishProducts.pathname}#main-content`,
        englishProducts.expectedStatus,
      );

      await expectCurrentNavigation(
        getDesktopNavigation(page),
        englishProductsNavigation,
        "page",
      );
    });
  });

  test.describe("Mobile navigation", () => {
    test.use({
      viewport: {
        width: 390,
        height: 844,
      },
      isMobile: true,
      hasTouch: true,
    });

    for (const scenario of navigationScenarios) {
      test(`identifies current mobile navigation on ${scenario.pathname}`, async ({
        page,
      }) => {
        await navigateToRoute(page, scenario.pathname, scenario.expectedStatus);

        const navigation = await openMobileNavigation(page, scenario.locale);

        await expectNavigationState(navigation, scenario.navigation);
      });
    }

    test("updates mobile navigation after selecting another page", async ({
      page,
    }) => {
      await navigateToRoute(
        page,
        englishHome.pathname,
        englishHome.expectedStatus,
      );

      const navigation = await openMobileNavigation(page, "en");

      const dialog = page.getByRole("dialog");

      await expectCurrentNavigation(navigation, englishHomeNavigation, "page");

      await getNavigationLink(navigation, englishProductsNavigation).click();

      await expect(page).toHaveURL(englishProducts.pathname);

      await expect(dialog).toBeHidden();

      const reopenedNavigation = await openMobileNavigation(page, "en");

      await expectCurrentNavigation(
        reopenedNavigation,
        englishProductsNavigation,
        "page",
      );
    });

    for (const route of negativeRoutes) {
      test(`does not activate mobile navigation on ${route.pathname}`, async ({
        page,
      }) => {
        await navigateToRoute(page, route.pathname, route.expectedStatus);

        const navigation = await openMobileNavigation(page, route.locale);

        await expectNoCurrentNavigation(navigation);
      });
    }
  });

  test.describe("Server-rendered navigation", () => {
    test.use({
      javaScriptEnabled: false,

      viewport: {
        width: 1440,
        height: 900,
      },
    });

    for (const scenario of navigationScenarios) {
      test(`preserves current navigation without JavaScript on ${scenario.pathname}`, async ({
        page,
      }) => {
        await navigateToRoute(page, scenario.pathname, scenario.expectedStatus);

        await expectNavigationState(
          getDesktopNavigation(page),
          scenario.navigation,
        );
      });
    }

    for (const route of negativeRoutes) {
      test(`does not activate navigation without JavaScript on ${route.pathname}`, async ({
        page,
      }) => {
        await navigateToRoute(page, route.pathname, route.expectedStatus);

        test.fail(
          true,
          "A11Y-013: Header navigation is missing from localized 404 responses when JavaScript is disabled.",
        );

        await expectNoCurrentNavigation(getDesktopNavigation(page));
      });
    }
  });
});
