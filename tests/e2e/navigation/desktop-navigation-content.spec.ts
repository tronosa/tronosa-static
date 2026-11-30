import { expect, test, type Locator, type Page } from "@playwright/test";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const items: readonly NavigationItemConfig[] = navigationItems;

const routes = getBuiltContentTestRoutes();

const homeRoutes = routes.filter(
  (route) => route.kind === "page" && route.id === "home",
);

const VIEWPORT = {
  width: 1440,
  height: 900,
};

const REPETITIONS = 10;

type NavigationGroup = {
  id: string;
  destinations: string[];
};

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function getNavigation(page: Page): Locator {
  return page.locator("[data-desktop-navigation]");
}

function getTrigger(navigation: Locator, groupId: string): Locator {
  return navigation.locator(`button[data-navigation-group="${groupId}"]`);
}

function getViewport(navigation: Locator): Locator {
  return navigation.locator(".tronosa-navigation-viewport");
}

function getActiveContent(navigation: Locator): Locator {
  return getViewport(navigation).locator(
    '.tronosa-navigation-content[data-state="open"]',
  );
}

async function visit(page: Page, pathname: string) {
  const response = await page.goto(pathname);

  expect(response?.status()).toBe(200);
}

async function openGroup(navigation: Locator, group: NavigationGroup) {
  const trigger = getTrigger(navigation, group.id);

  await trigger.hover();

  await expect(trigger).toHaveAttribute("aria-expanded", "true");
}

async function expectRenderedContent(
  navigation: Locator,
  group: NavigationGroup,
) {
  const viewport = getViewport(navigation);

  await expect(viewport).toBeVisible();

  await expect(viewport).toHaveAttribute("data-state", "open");

  const content = getActiveContent(navigation);

  await expect(content).toHaveCount(1);
  await expect(content).toBeVisible();

  const links = content.getByRole("link");

  await expect(links).toHaveCount(group.destinations.length);

  const actualPaths = await links.evaluateAll((elements) =>
    elements.map((element) => {
      const href = element.getAttribute("href");

      if (!href) {
        throw new Error("Navigation link has no href.");
      }

      return new URL(href, document.baseURI).pathname;
    }),
  );

  expect(actualPaths.map(normalizePathname).sort()).toEqual(
    group.destinations.map(normalizePathname).sort(),
  );

  await expect
    .poll(
      () =>
        content.evaluate((element) => {
          const bounds = element.getBoundingClientRect();

          if (bounds.width <= 0 || bounds.height <= 0) {
            return false;
          }

          let current: Element | null = element;

          while (current) {
            const styles = getComputedStyle(current);

            if (
              styles.display === "none" ||
              styles.visibility !== "visible" ||
              Number(styles.opacity) < 0.99
            ) {
              return false;
            }

            current = current.parentElement;
          }

          return true;
        }),
      {
        message: `Active content for "${group.id}" must be visually rendered.`,
      },
    )
    .toBe(true);

  for (const link of await links.all()) {
    await expect(link).toBeVisible();

    await expect(link).toHaveAccessibleName(/\S/);

    await expect
      .poll(
        () =>
          link.evaluate((element) => {
            const bounds = element.getBoundingClientRect();

            if (bounds.width <= 0 || bounds.height <= 0) {
              return false;
            }

            let current: Element | null = element;

            while (current) {
              const styles = getComputedStyle(current);

              if (
                styles.display === "none" ||
                styles.visibility !== "visible" ||
                Number(styles.opacity) < 0.99
              ) {
                return false;
              }

              current = current.parentElement;
            }

            return true;
          }),
        {
          message: `Every link in "${group.id}" must be visually rendered.`,
        },
      )
      .toBe(true);
  }

  const firstLink = links.first();

  await expect(firstLink).toBeInViewport();

  await expect
    .poll(
      () =>
        firstLink.evaluate((element) => {
          const bounds = element.getBoundingClientRect();

          const x = bounds.left + bounds.width / 2;

          const y = bounds.top + bounds.height / 2;

          const target = document.elementFromPoint(x, y);

          return target !== null && element.contains(target);
        }),
      {
        message: `Active navigation links in "${group.id}" must not be covered by stale content.`,
      },
    )
    .toBe(true);

  await firstLink.click({
    trial: true,
  });
}

async function closeNavigation(
  page: Page,
  navigation: Locator,
  groupId: string,
) {
  await page.mouse.move(0, 0);

  await expect(getTrigger(navigation, groupId)).toHaveAttribute(
    "aria-expanded",
    "false",
  );

  await expect(getViewport(navigation)).toBeHidden();
}

test.describe("Desktop navigation content @navigation @regression", () => {
  test.use({
    viewport: VIEWPORT,
  });

  for (const home of homeRoutes) {
    const localePages = routes.filter(
      (route) => route.locale === home.locale && route.kind === "page",
    );

    const groups: NavigationGroup[] = items.flatMap((item) => {
      if (item.kind !== "group") {
        return [];
      }

      const destinations = item.children.flatMap((child) => {
        const route = localePages.find((entry) => entry.id === child.id);

        return route ? [route.pathname] : [];
      });

      return destinations.length > 0
        ? [
            {
              id: item.id,
              destinations,
            },
          ]
        : [];
    });

    for (const motion of ["no-preference", "reduce"] as const) {
      test.describe(`${home.locale} | ${motion}`, () => {
        test.use({
          reducedMotion: motion,
        });

        for (const group of groups) {
          test(`${group.id} renders content after repeated opening`, async ({
            page,
          }) => {
            await visit(page, home.pathname);

            const navigation = getNavigation(page);

            for (let iteration = 0; iteration < REPETITIONS; iteration++) {
              await test.step(`Open and close ${iteration + 1}`, async () => {
                await openGroup(navigation, group);

                await expectRenderedContent(navigation, group);

                await closeNavigation(page, navigation, group.id);
              });
            }
          });

          test(`${group.id} renders content when reopened during closing`, async ({
            page,
          }) => {
            await visit(page, home.pathname);

            const navigation = getNavigation(page);

            const trigger = getTrigger(navigation, group.id);

            for (let iteration = 0; iteration < REPETITIONS; iteration++) {
              await test.step(`Interrupted closing ${iteration + 1}`, async () => {
                await openGroup(navigation, group);

                await expectRenderedContent(navigation, group);

                await page.mouse.move(0, 0);

                await expect(trigger).toHaveAttribute("aria-expanded", "false");

                // Do not wait for the
                // viewport exit animation.
                await trigger.hover();

                await expect(trigger).toHaveAttribute("aria-expanded", "true");

                await expectRenderedContent(navigation, group);
              });
            }
          });
        }

        if (groups.length >= 2) {
          test("renders correct content when switching groups", async ({
            page,
          }) => {
            await visit(page, home.pathname);

            const navigation = getNavigation(page);

            for (let iteration = 0; iteration < REPETITIONS; iteration++) {
              const orderedGroups =
                iteration % 2 === 0 ? groups : [...groups].reverse();

              for (const group of orderedGroups) {
                await openGroup(navigation, group);

                await expectRenderedContent(navigation, group);
              }
            }
          });

          test("renders correct content after rapid group switching", async ({
            page,
          }) => {
            await visit(page, home.pathname);

            const navigation = getNavigation(page);

            for (let iteration = 0; iteration < REPETITIONS; iteration++) {
              const orderedGroups =
                iteration % 2 === 0 ? groups : [...groups].reverse();

              for (const group of orderedGroups) {
                await openGroup(navigation, group);
              }

              const activeGroup = orderedGroups.at(-1);

              if (!activeGroup) {
                throw new Error("Expected an active navigation group.");
              }

              await expectRenderedContent(navigation, activeGroup);

              await expect(
                navigation.locator(
                  'button[data-navigation-group][aria-expanded="true"]',
                ),
              ).toHaveCount(1);
            }
          });
        }
      });
    }
  }
});
