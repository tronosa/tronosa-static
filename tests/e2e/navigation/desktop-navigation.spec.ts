import { expect, test, type Locator, type Page } from "@playwright/test";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const items: readonly NavigationItemConfig[] = navigationItems;

const routes = getBuiltContentTestRoutes();

const homeRoutes = routes.filter(
  (route) => route.kind === "page" && route.id === "home",
);

const DESKTOP_BREAKPOINT = 1280;
const PANEL_EDGE_GAP = 24;
const POSITION_TOLERANCE = 4;

const VIEWPORT_SELECTOR = ".tronosa-navigation-viewport";

function getNavigation(page: Page): Locator {
  return page.locator("[data-desktop-navigation]");
}

function getTrigger(navigation: Locator, groupId: string): Locator {
  return navigation.locator(`button[data-navigation-group="${groupId}"]`);
}

function getPanel(navigation: Locator): Locator {
  return navigation.locator(VIEWPORT_SELECTOR);
}

async function visit(page: Page, pathname: string) {
  const response = await page.goto(pathname);

  expect(response?.status()).toBe(200);
}

async function openGroup(
  navigation: Locator,
  groupId: string,
): Promise<Locator> {
  const trigger = getTrigger(navigation, groupId);

  await trigger.hover();

  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  await expect(getPanel(navigation)).toBeVisible();

  return trigger;
}

async function expectPanelPosition(
  page: Page,
  navigation: Locator,
  trigger: Locator,
) {
  const panel = getPanel(navigation);

  await expect
    .poll(
      async () => {
        const panelBounds = await panel.boundingBox();
        const triggerBounds = await trigger.boundingBox();

        if (!panelBounds || !triggerBounds) {
          return Number.POSITIVE_INFINITY;
        }

        const screenWidth = await page.evaluate(
          () => document.documentElement.clientWidth,
        );

        const triggerCenter = triggerBounds.x + triggerBounds.width / 2;

        const desiredLeft = triggerCenter - panelBounds.width / 2;

        const maximumLeft = Math.max(
          PANEL_EDGE_GAP,
          screenWidth - panelBounds.width - PANEL_EDGE_GAP,
        );

        const expectedLeft = Math.min(
          Math.max(desiredLeft, PANEL_EDGE_GAP),
          maximumLeft,
        );

        return Math.abs(panelBounds.x - expectedLeft);
      },
      {
        message:
          "Panel horizontal position differs from its expected trigger alignment.",
      },
    )
    .toBeLessThanOrEqual(POSITION_TOLERANCE);
}

async function expectPanelWithinViewport(page: Page, navigation: Locator) {
  await expect
    .poll(
      async () => {
        const bounds = await getPanel(navigation).boundingBox();

        if (!bounds) {
          return Number.POSITIVE_INFINITY;
        }

        const screenWidth = await page.evaluate(
          () => document.documentElement.clientWidth,
        );

        const leftOverflow = Math.max(0, -bounds.x);

        const rightOverflow = Math.max(
          0,
          bounds.x + bounds.width - screenWidth,
        );

        return Math.max(leftOverflow, rightOverflow);
      },
      {
        message: "Navigation panel exceeds the horizontal viewport boundaries.",
      },
    )
    .toBeLessThanOrEqual(POSITION_TOLERANCE);
}

test.describe("Desktop navigation @navigation @a11y", () => {
  test.use({
    viewport: {
      width: 1440,
      height: 900,
    },
  });

  for (const home of homeRoutes) {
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

    test.describe(home.locale, () => {
      for (const group of groups) {
        test(`${group.id} opens on hover and follows its trigger`, async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = await openGroup(navigation, group.id);

          await expectPanelPosition(page, navigation, trigger);

          await expectPanelWithinViewport(page, navigation);
        });

        test(`${group.id} remains open when entering its panel`, async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = await openGroup(navigation, group.id);

          const panel = getPanel(navigation);

          await panel.hover();

          await expect(trigger).toHaveAttribute("aria-expanded", "true");

          await expect(panel).toBeVisible();
        });

        test(`${group.id} supports keyboard opening`, async ({ page }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = getTrigger(navigation, group.id);

          await trigger.focus();

          await expect(trigger).toBeFocused();

          await page.keyboard.press("Enter");

          await expect(trigger).toHaveAttribute("aria-expanded", "true");

          await expect(getPanel(navigation)).toBeVisible();
        });

        test(`${group.id} supports keyboard entry into its panel`, async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = getTrigger(navigation, group.id);

          await trigger.focus();

          await page.keyboard.press("Enter");

          await expect(trigger).toHaveAttribute("aria-expanded", "true");

          await page.keyboard.press("ArrowDown");

          const firstLink = getPanel(navigation).getByRole("link").first();

          await expect(firstLink).toBeFocused();
        });

        test(`${group.id} closes on Escape and restores focus`, async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = getTrigger(navigation, group.id);

          await trigger.focus();

          await page.keyboard.press("Enter");

          await expect(trigger).toHaveAttribute("aria-expanded", "true");

          await page.keyboard.press("ArrowDown");

          await expect(
            getPanel(navigation).getByRole("link").first(),
          ).toBeFocused();

          await page.keyboard.press("Escape");

          await expect(trigger).toHaveAttribute("aria-expanded", "false");

          await expect(getPanel(navigation)).toBeHidden();

          await expect(trigger).toBeFocused();
        });

        test(`${group.id} closes when focus moves outside navigation`, async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = await openGroup(navigation, group.id);

          const main = page.locator("#main-content");

          await main.click();

          await expect(trigger).toHaveAttribute("aria-expanded", "false");

          await expect(getPanel(navigation)).toBeHidden();
        });

        test(`${group.id} respects reduced motion`, async ({ page }) => {
          await page.emulateMedia({
            reducedMotion: "reduce",
          });

          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const trigger = await openGroup(navigation, group.id);

          const panel = getPanel(navigation);

          const motion = await panel.evaluate((element) => {
            const style = getComputedStyle(element);

            return {
              animation: style.animationDuration,
              transition: style.transitionDuration,
            };
          });

          const durations = [
            ...motion.animation.split(","),
            ...motion.transition.split(","),
          ];

          expect(
            durations.every((duration) => Number.parseFloat(duration) === 0),
          ).toBe(true);

          await expectPanelPosition(page, navigation, trigger);
        });

        for (const width of [DESKTOP_BREAKPOINT, 1440, 1920]) {
          test(`${group.id} has no horizontal overflow at ${width}px`, async ({
            page,
          }) => {
            await page.setViewportSize({
              width,
              height: 900,
            });

            await visit(page, home.pathname);

            const navigation = getNavigation(page);

            const trigger = await openGroup(navigation, group.id);

            await expectPanelPosition(page, navigation, trigger);

            await expectPanelWithinViewport(page, navigation);

            await expect
              .poll(() =>
                page.evaluate(
                  () =>
                    document.documentElement.scrollWidth <=
                    document.documentElement.clientWidth + 1,
                ),
              )
              .toBe(true);
          });
        }
      }

      if (groups.length >= 2) {
        test("switches between available groups using a shared viewport", async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          for (const group of groups) {
            const trigger = await openGroup(navigation, group.id);

            await expect(
              navigation.locator(
                'button[data-navigation-group][aria-expanded="true"]',
              ),
            ).toHaveCount(1);

            await expect(getPanel(navigation)).toHaveCount(1);

            await expectPanelPosition(page, navigation, trigger);
          }

          for (const group of [...groups].reverse()) {
            const trigger = await openGroup(navigation, group.id);

            await expectPanelPosition(page, navigation, trigger);

            await expectPanelWithinViewport(page, navigation);
          }
        });

        test("switches groups without leaving multiple expanded triggers", async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          for (let iteration = 0; iteration < 3; iteration++) {
            for (const group of groups) {
              await getTrigger(navigation, group.id).hover();
            }
          }

          const lastGroup = groups.at(-1);

          if (!lastGroup) {
            throw new Error("Expected navigation groups.");
          }

          const lastTrigger = getTrigger(navigation, lastGroup.id);

          await expect(lastTrigger).toHaveAttribute("aria-expanded", "true");

          await expect(
            navigation.locator(
              'button[data-navigation-group][aria-expanded="true"]',
            ),
          ).toHaveCount(1);

          await expectPanelPosition(page, navigation, lastTrigger);
        });
      }

      test("switches navigation at the desktop breakpoint", async ({
        page,
      }) => {
        await visit(page, home.pathname);

        const navigation = getNavigation(page);

        await expect(navigation).toBeVisible();

        await page.setViewportSize({
          width: DESKTOP_BREAKPOINT - 1,
          height: 900,
        });

        await expect(navigation).toBeHidden();

        await page.setViewportSize({
          width: DESKTOP_BREAKPOINT,
          height: 900,
        });

        await expect(navigation).toBeVisible();
      });

      if (groups.length > 0) {
        test("closes an open panel when switching to mobile", async ({
          page,
        }) => {
          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const firstGroup = groups[0];

          if (!firstGroup) {
            throw new Error("Expected a navigation group.");
          }

          await openGroup(navigation, firstGroup.id);

          await page.setViewportSize({
            width: DESKTOP_BREAKPOINT - 1,
            height: 900,
          });

          await expect(navigation).toBeHidden();

          await page.setViewportSize({
            width: DESKTOP_BREAKPOINT,
            height: 900,
          });

          await expect(navigation).toBeVisible();

          await expect(
            navigation.locator(
              'button[data-navigation-group][aria-expanded="true"]',
            ),
          ).toHaveCount(0);

          await expect(getPanel(navigation)).toBeHidden();
        });

        test("preserves navigation functionality after viewport resize", async ({
          page,
        }) => {
          await page.emulateMedia({
            reducedMotion: "reduce",
          });

          await visit(page, home.pathname);

          const navigation = getNavigation(page);

          const firstGroup = groups[0];

          if (!firstGroup) {
            throw new Error("Expected a navigation group.");
          }

          const trigger = getTrigger(navigation, firstGroup.id);
          const panel = getPanel(navigation);

          async function ensurePanelOpen() {
            await expect(trigger).toBeVisible();

            if ((await trigger.getAttribute("aria-expanded")) !== "true") {
              await trigger.focus();
              await page.keyboard.press("Enter");
            }

            await expect(trigger).toHaveAttribute("aria-expanded", "true");

            await expect(panel).toBeVisible();
          }

          await ensurePanelOpen();

          await expectPanelPosition(page, navigation, trigger);
          await expectPanelWithinViewport(page, navigation);

          for (const width of [1920, 1440, DESKTOP_BREAKPOINT]) {
            await test.step(`Preserves navigation at ${width}px`, async () => {
              await page.setViewportSize({
                width,
                height: 900,
              });

              await expect(navigation).toBeVisible();

              await page.mouse.move(0, 0);

              // Close the existing panel before verifying interaction
              // at the new viewport dimensions.
              await page.keyboard.press("Escape");

              await expect(trigger).toHaveAttribute("aria-expanded", "false");

              await expect(panel).toBeHidden();

              await ensurePanelOpen();

              await expectPanelPosition(page, navigation, trigger);

              await expectPanelWithinViewport(page, navigation);

              await expect
                .poll(() =>
                  page.evaluate(
                    () =>
                      document.documentElement.scrollWidth -
                      document.documentElement.clientWidth,
                  ),
                )
                .toBeLessThanOrEqual(1);

              await expect(
                navigation.locator(
                  'button[data-navigation-group][aria-expanded="true"]',
                ),
              ).toHaveCount(1);
            });
          }

          await page.keyboard.press("Escape");

          await expect(trigger).toHaveAttribute("aria-expanded", "false");

          await expect(panel).toBeHidden();
        });
      }
    });
  }
});
