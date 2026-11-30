import { expect, test, type Locator } from "@playwright/test";

import { footerGroups } from "@/components/navigation/Footer/footer.config";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const routes = getBuiltContentTestRoutes();

const homeRoutes = routes.filter(
  (route) => route.kind === "page" && route.id === "home",
);

function normalize(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

async function getLinkPathnames(container: Locator): Promise<string[]> {
  const paths = await container
    .locator("a[href]")
    .evaluateAll((elements) =>
      elements.map(
        (element) => new URL((element as HTMLAnchorElement).href).pathname,
      ),
    );

  return paths.map(normalize);
}

test.describe("Footer navigation @footer @a11y", () => {
  for (const home of homeRoutes) {
    const groups = footerGroups.flatMap((group) => {
      const paths = group.pages.flatMap((page) => {
        const route = routes.find(
          (entry) =>
            entry.kind === "page" &&
            entry.locale === home.locale &&
            entry.id === page.id,
        );

        return route ? [normalize(route.pathname)] : [];
      });

      return paths.length ? [{ id: group.id, paths }] : [];
    });

    test.describe(home.locale, () => {
      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({
          reducedMotion: "reduce",
        });
      });

      test("renders configured desktop navigation", async ({ page }) => {
        await page.setViewportSize({
          width: 1440,
          height: 1000,
        });

        const response = await page.goto(home.pathname);

        expect(response?.status()).toBe(200);

        const navigation = page.locator("footer [data-footer-navigation]");

        if (groups.length === 0) {
          await expect(navigation).toHaveCount(0);

          return;
        }

        await expect(navigation).toBeVisible();

        await expect(navigation).toHaveAccessibleName(/\S/);

        await expect(navigation.locator("[data-footer-group]")).toHaveCount(
          groups.length,
        );

        await expect(navigation.getByRole("button")).toHaveCount(0);

        const renderedGroupIds = await navigation
          .locator("[data-footer-group]")
          .evaluateAll((elements) =>
            elements.map((element) =>
              element.getAttribute("data-footer-group"),
            ),
          );

        expect(renderedGroupIds).toEqual(groups.map((group) => group.id));

        for (const group of groups) {
          const container = navigation.locator(
            `[data-footer-group="${group.id}"]`,
          );

          expect(await getLinkPathnames(container)).toEqual(group.paths);

          for (const link of await container.getByRole("link").all()) {
            await expect(link).toBeVisible();

            await expect(link).toHaveAccessibleName(/\S/);
          }
        }

        const paths = await getLinkPathnames(navigation);

        expect(new Set(paths).size).toBe(paths.length);
      });

      test.describe("Mobile accordion", () => {
        test.use({
          viewport: {
            width: 390,
            height: 844,
          },

          isMobile: true,
          hasTouch: true,
        });

        test("renders collapsed groups", async ({ page }) => {
          await page.goto(home.pathname);

          const navigation = page.locator("footer [data-footer-navigation]");

          if (groups.length === 0) {
            await expect(navigation).toHaveCount(0);

            return;
          }

          const triggers = navigation.getByRole("button");

          await expect(triggers).toHaveCount(groups.length);

          for (const trigger of await triggers.all()) {
            await expect(trigger).toBeVisible();

            await expect(trigger).toHaveAccessibleName(/\S/);

            await expect(trigger).toHaveAttribute("aria-expanded", "false");
          }

          await expect(navigation.getByRole("link")).toHaveCount(0);
        });

        for (const group of groups) {
          test(`opens and closes ${group.id}`, async ({ page }) => {
            await page.goto(home.pathname);

            const container = page.locator(
              `footer [data-footer-group="${group.id}"]`,
            );

            const trigger = container.getByRole("button");

            await trigger.click();

            await expect(trigger).toHaveAttribute("aria-expanded", "true");

            await expect(trigger).toHaveAttribute("aria-controls", /\S/);

            const contentId = await trigger.getAttribute("aria-controls");

            const controlledIds = await container
              .locator("[id]")
              .filter({ visible: true })
              .evaluateAll((elements) => elements.map((element) => element.id));

            expect(controlledIds).toContain(contentId);

            expect(await getLinkPathnames(container)).toEqual(group.paths);

            for (const link of await container.getByRole("link").all()) {
              await expect(link).toBeVisible();
            }

            await trigger.click();

            await expect(trigger).toHaveAttribute("aria-expanded", "false");

            await expect(container.getByRole("link")).toHaveCount(0);
          });
        }

        if (groups.length >= 2) {
          test("supports multiple expanded groups", async ({ page }) => {
            await page.goto(home.pathname);

            const navigation = page.locator("footer [data-footer-navigation]");

            const triggers = navigation.getByRole("button");

            await triggers.nth(0).click();

            await triggers.nth(1).click();

            await expect(
              navigation.locator('button[aria-expanded="true"]'),
            ).toHaveCount(2);
          });

          test("excludes collapsed links from keyboard navigation", async ({
            page,
          }) => {
            await page.goto(home.pathname);

            const triggers = page
              .locator("footer [data-footer-navigation]")
              .getByRole("button");

            await triggers.first().focus();

            await page.keyboard.press("Tab");

            await expect(triggers.nth(1)).toBeFocused();
          });
        }

        if (groups.length > 0) {
          test("supports keyboard interaction", async ({ page }) => {
            await page.goto(home.pathname);

            const triggers = page
              .locator("footer [data-footer-navigation]")
              .getByRole("button");

            const first = triggers.first();

            await first.focus();

            await page.keyboard.press("Enter");

            await expect(first).toHaveAttribute("aria-expanded", "true");

            await page.keyboard.press("Space");

            await expect(first).toHaveAttribute("aria-expanded", "false");

            await page.keyboard.press("End");

            await expect(triggers.last()).toBeFocused();

            await page.keyboard.press("Home");

            await expect(first).toBeFocused();
          });
        }
      });

      if (groups.length > 0) {
        test("preserves navigation across breakpoints", async ({ page }) => {
          await page.setViewportSize({
            width: 390,
            height: 844,
          });

          await page.goto(home.pathname);

          const navigation = page.locator("footer [data-footer-navigation]");

          await expect(navigation.getByRole("link")).toHaveCount(0);

          await page.setViewportSize({
            width: 1440,
            height: 1000,
          });

          await expect(navigation.getByRole("link")).toHaveCount(
            groups.reduce((count, group) => count + group.paths.length, 0),
          );

          await expect(navigation.getByRole("button")).toHaveCount(0);

          await page.setViewportSize({
            width: 390,
            height: 844,
          });

          await expect(navigation.getByRole("button")).toHaveCount(
            groups.length,
          );

          await expect(navigation.getByRole("link")).toHaveCount(0);
        });

        for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
          test(`has no footer overflow at ${width}px`, async ({ page }) => {
            await page.setViewportSize({
              width,
              height: 900,
            });

            await page.goto(home.pathname);

            const navigation = page.locator("footer [data-footer-navigation]");

            await expect(navigation).toBeVisible();

            await expect
              .poll(() =>
                navigation.evaluate(
                  (element) => element.scrollWidth > element.clientWidth + 1,
                ),
              )
              .toBe(false);
          });
        }
      }

      test.describe("Server-rendered footer", () => {
        test.use({
          javaScriptEnabled: false,

          viewport: {
            width: 1440,
            height: 900,
          },
        });

        test("contains every configured footer destination", async ({
          page,
        }) => {
          const response = await page.goto(home.pathname);

          expect(response?.status()).toBe(200);

          const navigation = page.locator("footer [data-footer-navigation]");

          if (groups.length === 0) {
            await expect(navigation).toHaveCount(0);

            return;
          }

          for (const group of groups) {
            const container = navigation.locator(
              `[data-footer-group="${group.id}"]`,
            );

            expect(await getLinkPathnames(container)).toEqual(group.paths);

            for (const link of await container.getByRole("link").all()) {
              await expect(link).toBeVisible();
            }
          }
        });
      });
    });
  }
});
