import { expect, test } from "@playwright/test";

import site from "@/content/config/site.json";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const homeRoutes = getBuiltContentTestRoutes().filter(
  (route) => route.kind === "page" && route.id === "home",
);

const profiles = [...new Set(site.socialProfiles)];

const viewports = [
  {
    name: "desktop",
    width: 1440,
    height: 1000,
  },
  {
    name: "mobile",
    width: 390,
    height: 844,
  },
] as const;

test.describe("Footer social links @footer @a11y", () => {
  for (const home of homeRoutes) {
    for (const viewport of viewports) {
      test(`${home.locale} renders social links on ${viewport.name}`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        const response = await page.goto(home.pathname);

        expect(response?.status()).toBe(200);

        const navigation = page.locator("footer [data-footer-social-links]");

        if (profiles.length === 0) {
          await expect(navigation).toHaveCount(0);

          return;
        }

        await expect(navigation).toBeVisible();
        await expect(navigation).toHaveAccessibleName(/\S/);

        const links = navigation.getByRole("link");

        await expect(links).toHaveCount(profiles.length);

        for (const [index, href] of profiles.entries()) {
          const link = links.nth(index);

          await expect(link).toBeVisible();
          await expect(link).toHaveAccessibleName(/\S/);
          await expect(link).toHaveAttribute("href", href);
          await expect(link).toHaveAttribute("target", "_blank");
          await expect(link).toHaveAttribute("rel", "noopener noreferrer");
        }
      });
    }
  }
});
