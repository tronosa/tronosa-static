import { expect, test } from "@playwright/test";

const routes = [
  {
    locale: "sr-Cyrl",
    home: "/",
    target: "/za-partnere/horeca#private-label-introduction",
  },
  {
    locale: "sr-Latn",
    home: "/sr-Latn",
    target: "/sr-Latn/za-partnere/horeca#private-label-introduction",
  },
  {
    locale: "en",
    home: "/en",
    target: "/en/for-partners/horeca#private-label-introduction",
  },
] as const;

for (const route of routes) {
  test.describe(`Section navigation: ${route.locale}`, () => {
    test("navigates to the Private Label section", async ({ page }) => {
      await page.goto(route.home);

      const link = page.locator("article").getByRole("link", {
        name: "Private Label",
        exact: true,
      });

      await expect(link).toHaveCount(1);

      await expect(link).toHaveAttribute("href", route.target);

      await link.click();

      await expect(page).toHaveURL(
        (url) => `${url.pathname}${url.hash}` === route.target,
      );

      const section = page.locator("#private-label-introduction");

      await expect(section).toBeVisible();
      await expect(section).toBeInViewport();
    });
  });
}
