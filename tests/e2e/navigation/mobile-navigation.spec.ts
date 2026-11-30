import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import type { Locale } from "@/i18n/config";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const items: readonly NavigationItemConfig[] = navigationItems;

const routes = getBuiltContentTestRoutes();

const homeRoutes = routes.filter(
  (route) => route.kind === "page" && route.id === "home",
);

const DESKTOP_BREAKPOINT = 1280;

const MOBILE_VIEWPORT = {
  width: 390,
  height: 844,
};

type HeaderMessages = {
  mobileMenu: {
    openLabel: string;
    closeLabel: string;
    title: string;
  };
};

function readHeaderMessages(locale: Locale): HeaderMessages {
  const dictionary = JSON.parse(
    readFileSync(
      resolve(process.cwd(), "src/dictionaries", `${locale}.json`),
      "utf8",
    ),
  ) as {
    Header: HeaderMessages;
  };

  return dictionary.Header;
}

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function getOpenButton(page: Page, messages: HeaderMessages): Locator {
  return page.getByRole("button", {
    name: messages.mobileMenu.openLabel,
    exact: true,
    includeHidden: true,
  });
}

function getCloseButton(page: Page, messages: HeaderMessages): Locator {
  return page.getByRole("dialog").getByRole("button", {
    name: messages.mobileMenu.closeLabel,
    exact: true,
  });
}

function getDialog(page: Page): Locator {
  return page.getByRole("dialog");
}

function getNavigation(page: Page): Locator {
  return getDialog(page).getByRole("navigation");
}

function getGroup(navigation: Locator, groupId: string): Locator {
  return navigation.locator(`button[data-navigation-group="${groupId}"]`);
}

function getLink(navigation: Locator, pathname: string): Locator {
  const path = normalizePathname(pathname);

  return navigation
    .locator(
      path === "/" ? 'a[href="/"]' : `a[href="${path}"], a[href="${path}/"]`,
    )
    .filter({ visible: true });
}

async function visit(page: Page, pathname: string) {
  const response = await page.goto(pathname);

  expect(response?.status()).toBe(200);
}

async function openMenu(
  page: Page,
  messages: HeaderMessages,
): Promise<Locator> {
  const trigger = getOpenButton(page, messages);

  await expect(trigger).toBeVisible();

  await trigger.click();

  const dialog = getDialog(page);

  await expect(dialog).toBeVisible();

  await expect(dialog).toHaveAttribute("aria-modal", "true");

  return dialog;
}

async function expandGroup(
  navigation: Locator,
  groupId: string,
): Promise<Locator> {
  const trigger = getGroup(navigation, groupId);

  await expect(trigger).toBeVisible();

  if ((await trigger.getAttribute("aria-expanded")) !== "true") {
    await trigger.click();
  }

  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  return trigger;
}

async function expectFocusWithin(container: Locator) {
  await expect
    .poll(() =>
      container.evaluate((element) => element.contains(document.activeElement)),
    )
    .toBe(true);
}

async function getScrollState(page: Page) {
  return page.evaluate(() => ({
    bodyOverflow: getComputedStyle(document.body).overflowY,

    rootOverflow: getComputedStyle(document.documentElement).overflowY,

    bodyPosition: getComputedStyle(document.body).position,

    scrollLocked: document.body.hasAttribute("data-scroll-locked"),
  }));
}

type ScrollState = Awaited<ReturnType<typeof getScrollState>>;

async function expectScrollLocked(page: Page) {
  await expect
    .poll(
      async () => {
        const state = await getScrollState(page);

        return (
          state.scrollLocked ||
          state.bodyOverflow === "hidden" ||
          state.bodyOverflow === "clip" ||
          state.rootOverflow === "hidden" ||
          state.rootOverflow === "clip" ||
          state.bodyPosition === "fixed"
        );
      },
      {
        message:
          "Background scrolling must be locked while the navigation dialog is open.",
      },
    )
    .toBe(true);
}

async function expectScrollUnlocked(page: Page, originalState: ScrollState) {
  await expect
    .poll(() => getScrollState(page), {
      message:
        "The original document scroll state must be restored after closing navigation.",
    })
    .toEqual(originalState);
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
}

test.describe("Mobile navigation @navigation @a11y", () => {
  test.use({
    viewport: MOBILE_VIEWPORT,
    isMobile: true,
    hasTouch: true,
  });

  for (const home of homeRoutes) {
    const messages = readHeaderMessages(home.locale);

    const localePages = routes.filter(
      (route) => route.locale === home.locale && route.kind === "page",
    );

    const groups = items.flatMap((item) => {
      if (item.kind !== "group") {
        return [];
      }

      const destinations = item.children.flatMap((child) => {
        const route = localePages.find((entry) => entry.id === child.id);

        return route ? [route] : [];
      });

      return destinations.length
        ? [
            {
              id: item.id,
              destinations,
            },
          ]
        : [];
    });

    const destinations = items.flatMap((item) => {
      const links = item.kind === "group" ? item.children : [item];

      return links.flatMap((link) => {
        const route = localePages.find((entry) => entry.id === link.id);

        if (!route) {
          return [];
        }

        return [
          {
            ...route,
            groupId: item.kind === "group" ? item.id : undefined,
          },
        ];
      });
    });

    test.describe(home.locale, () => {
      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({
          reducedMotion: "reduce",
        });
      });

      test("renders a closed navigation dialog initially", async ({ page }) => {
        await visit(page, home.pathname);

        const trigger = getOpenButton(page, messages);

        await expect(trigger).toBeVisible();

        await expect(trigger).toHaveAccessibleName(
          messages.mobileMenu.openLabel,
        );

        await expect(trigger).toHaveAttribute("aria-expanded", "false");

        await expect(getDialog(page)).toBeHidden();

        await expect(page.locator("[data-desktop-navigation]")).toBeHidden();
      });

      test("opens an accessible modal navigation", async ({ page }) => {
        await visit(page, home.pathname);

        const dialog = await openMenu(page, messages);

        await expect(dialog).toHaveAccessibleName(messages.mobileMenu.title);

        await expect(getNavigation(page)).toHaveAccessibleName(/\S/);

        await expect(getCloseButton(page, messages)).toBeVisible();

        await expect(getOpenButton(page, messages)).toHaveAttribute(
          "aria-expanded",
          "true",
        );

        await expectFocusWithin(dialog);
      });

      test("closes using the close button and restores focus", async ({
        page,
      }) => {
        await visit(page, home.pathname);

        await openMenu(page, messages);

        await getCloseButton(page, messages).click();

        await expect(getDialog(page)).toBeHidden();

        const trigger = getOpenButton(page, messages);

        await expect(trigger).toHaveAttribute("aria-expanded", "false");

        await expect(trigger).toBeFocused();
      });

      test("closes using Escape and restores focus", async ({ page }) => {
        await visit(page, home.pathname);

        await openMenu(page, messages);

        await page.keyboard.press("Escape");

        await expect(getDialog(page)).toBeHidden();

        await expect(getOpenButton(page, messages)).toBeFocused();
      });

      test("supports keyboard opening", async ({ page }) => {
        await visit(page, home.pathname);

        const trigger = getOpenButton(page, messages);

        await trigger.focus();

        await expect(trigger).toBeFocused();

        await page.keyboard.press("Enter");

        const dialog = getDialog(page);

        await expect(dialog).toBeVisible();

        await expectFocusWithin(dialog);
      });

      test("traps forward and backward keyboard focus", async ({ page }) => {
        await visit(page, home.pathname);

        const dialog = await openMenu(page, messages);

        const focusableCount = await dialog
          .locator(
            [
              "a[href]",
              "button:not([disabled])",
              '[tabindex]:not([tabindex="-1"])',
            ].join(","),
          )
          .filter({ visible: true })
          .count();

        expect(focusableCount).toBeGreaterThan(0);

        for (let index = 0; index < focusableCount + 2; index++) {
          await page.keyboard.press("Tab");

          await expectFocusWithin(dialog);
        }

        for (let index = 0; index < focusableCount + 2; index++) {
          await page.keyboard.press("Shift+Tab");

          await expectFocusWithin(dialog);
        }
      });

      test("locks background scrolling and restores it after closing", async ({
        page,
      }) => {
        await visit(page, home.pathname);

        const originalScrollState = await getScrollState(page);

        await openMenu(page, messages);

        await expectScrollLocked(page);

        await getCloseButton(page, messages).click();

        await expect(getDialog(page)).toBeHidden();

        await expectScrollUnlocked(page, originalScrollState);
      });

      test("restores background scrolling after Escape", async ({ page }) => {
        await visit(page, home.pathname);

        const originalScrollState = await getScrollState(page);

        await openMenu(page, messages);

        await expectScrollLocked(page);

        await page.keyboard.press("Escape");

        await expect(getDialog(page)).toBeHidden();

        await expectScrollUnlocked(page, originalScrollState);
      });

      for (const group of groups) {
        test(`opens and collapses group ${group.id}`, async ({ page }) => {
          await visit(page, home.pathname);

          await openMenu(page, messages);

          const navigation = getNavigation(page);

          const trigger = await expandGroup(navigation, group.id);

          await expect(trigger).toHaveAttribute("aria-controls", /\S/);

          for (const destination of group.destinations) {
            const link = getLink(navigation, destination.pathname);

            await expect(link).toHaveCount(1);

            await expect(link).toBeVisible();

            await expect(link).toHaveAccessibleName(/\S/);
          }

          await trigger.click();

          await expect(trigger).toHaveAttribute("aria-expanded", "false");

          for (const destination of group.destinations) {
            await expect(getLink(navigation, destination.pathname)).toHaveCount(
              0,
            );
          }
        });

        test(`supports keyboard interaction for ${group.id}`, async ({
          page,
        }) => {
          await visit(page, home.pathname);

          await openMenu(page, messages);

          const navigation = getNavigation(page);

          const trigger = getGroup(navigation, group.id);

          if ((await trigger.getAttribute("aria-expanded")) === "true") {
            await trigger.click();
          }

          await trigger.focus();

          await page.keyboard.press("Enter");

          await expect(trigger).toHaveAttribute("aria-expanded", "true");

          await page.keyboard.press("Space");

          await expect(trigger).toHaveAttribute("aria-expanded", "false");

          await expect(trigger).toBeFocused();
        });
      }

      if (groups.length >= 2) {
        test("expands only one group at a time", async ({ page }) => {
          await visit(page, home.pathname);

          await openMenu(page, messages);

          const navigation = getNavigation(page);

          for (const group of groups) {
            const trigger = await expandGroup(navigation, group.id);

            await expect(trigger).toHaveAttribute("aria-expanded", "true");

            await expect(
              navigation.locator(
                'button[data-navigation-group][aria-expanded="true"]',
              ),
            ).toHaveCount(1);

            for (const otherGroup of groups) {
              if (otherGroup.id === group.id) {
                continue;
              }

              await expect(getGroup(navigation, otherGroup.id)).toHaveAttribute(
                "aria-expanded",
                "false",
              );
            }
          }
        });
      }

      for (const destination of destinations) {
        test(`releases scroll lock after navigating to ${destination.id}`, async ({
          page,
        }) => {
          const source = routes.find(
            (route) =>
              route.locale === home.locale &&
              normalizePathname(route.pathname) !==
                normalizePathname(destination.pathname),
          );

          if (!source) {
            test.skip(true, "No alternative source route is available.");

            return;
          }

          await visit(page, source.pathname);

          const originalScrollState = await getScrollState(page);

          await openMenu(page, messages);

          await expectScrollLocked(page);

          const navigation = getNavigation(page);

          if (destination.groupId) {
            await expandGroup(navigation, destination.groupId);
          }

          const link = getLink(navigation, destination.pathname);

          await expect(link).toBeVisible();

          await link.click();

          await expect
            .poll(() => normalizePathname(new URL(page.url()).pathname))
            .toBe(normalizePathname(destination.pathname));

          await expect(getDialog(page)).toBeHidden();

          await expectScrollUnlocked(page, originalScrollState);

          await expect(getOpenButton(page, messages)).toBeVisible();
        });
      }

      for (const width of [320, 390, 768, 1024, DESKTOP_BREAKPOINT - 1]) {
        test(`fits the mobile viewport at ${width}px`, async ({ page }) => {
          await page.setViewportSize({
            width,
            height: 844,
          });

          await visit(page, home.pathname);

          const dialog = await openMenu(page, messages);

          await expectNoHorizontalOverflow(page);

          await expect
            .poll(async () => {
              const bounds = await dialog.boundingBox();

              if (!bounds) {
                return Number.POSITIVE_INFINITY;
              }

              const viewport = await page.evaluate(
                () => document.documentElement.clientWidth,
              );

              return Math.max(0, -bounds.x, bounds.x + bounds.width - viewport);
            })
            .toBeLessThanOrEqual(1);

          const navigation = getNavigation(page);

          for (const group of groups) {
            await expandGroup(navigation, group.id);

            await expectNoHorizontalOverflow(page);

            await expect
              .poll(() =>
                dialog.evaluate(
                  (element) => element.scrollWidth - element.clientWidth,
                ),
              )
              .toBeLessThanOrEqual(1);
          }

          await getCloseButton(page, messages).click();

          await expect(dialog).toBeHidden();
        });
      }

      test("closes the dialog and releases scroll lock at the desktop breakpoint", async ({
        page,
      }) => {
        await visit(page, home.pathname);

        const originalScrollState = await getScrollState(page);

        await openMenu(page, messages);

        await expectScrollLocked(page);

        await page.setViewportSize({
          width: DESKTOP_BREAKPOINT,
          height: 900,
        });

        await expect(getDialog(page)).toBeHidden();

        await expect(page.locator("[data-desktop-navigation]")).toBeVisible();

        await expect(getOpenButton(page, messages)).toBeHidden();

        await expectScrollUnlocked(page, originalScrollState);

        await page.setViewportSize(MOBILE_VIEWPORT);

        await expect(getOpenButton(page, messages)).toBeVisible();

        await expect(getDialog(page)).toBeHidden();

        await openMenu(page, messages);

        await expectScrollLocked(page);

        await expectFocusWithin(getDialog(page));

        await getCloseButton(page, messages).click();

        await expect(getDialog(page)).toBeHidden();

        await expectScrollUnlocked(page, originalScrollState);
      });

      test("supports repeated opening and closing without stale dialog state", async ({
        page,
      }) => {
        await visit(page, home.pathname);

        const originalScrollState = await getScrollState(page);

        for (let index = 0; index < 3; index++) {
          await openMenu(page, messages);

          await expect(page.getByRole("dialog")).toHaveCount(1);

          await expectScrollLocked(page);

          await getCloseButton(page, messages).click();

          await expect(getDialog(page)).toBeHidden();

          await expectScrollUnlocked(page, originalScrollState);

          await expect(getOpenButton(page, messages)).toBeFocused();
        }
      });

      test("disables dialog animations with reduced motion", async ({
        page,
      }) => {
        await visit(page, home.pathname);

        const dialog = await openMenu(page, messages);

        const motion = await dialog.evaluate((element) => {
          const styles = getComputedStyle(element);

          const animationNames = styles.animationName
            .split(",")
            .map((name) => name.trim());

          const animationDurations = styles.animationDuration
            .split(",")
            .map((duration) => Number.parseFloat(duration));

          const transitionProperties = styles.transitionProperty
            .split(",")
            .map((property) => property.trim());

          const transitionDurations = styles.transitionDuration
            .split(",")
            .map((duration) => Number.parseFloat(duration));

          const animationEnabled = animationNames.some(
            (name, index) =>
              name !== "none" &&
              (animationDurations[index % animationDurations.length] ?? 0) > 0,
          );

          const transitionEnabled = transitionProperties.some(
            (property, index) =>
              property !== "none" &&
              (transitionDurations[index % transitionDurations.length] ?? 0) >
                0,
          );

          return {
            reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches,

            animationEnabled,
            transitionEnabled,
          };
        });

        expect(motion).toEqual({
          reducedMotion: true,
          animationEnabled: false,
          transitionEnabled: false,
        });
      });
    });
  }
});
