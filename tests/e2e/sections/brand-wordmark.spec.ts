import { expect, test, type Locator } from "@playwright/test";

const WORDMARK_PATH = "/brand/tronosa-wordmark.svg";

const routes = [
  {
    locale: "sr-Cyrl",
    home: "/",
    contact: "/kontakt",
  },
  {
    locale: "sr-Latn",
    home: "/sr-Latn",
    contact: "/sr-Latn/kontakt",
  },
  {
    locale: "en",
    home: "/en",
    contact: "/en/contact",
  },
] as const;

const viewports = [
  {
    name: "mobile",
    width: 390,
    height: 844,
  },
  {
    name: "tablet",
    width: 768,
    height: 1024,
  },
  {
    name: "desktop",
    width: 1440,
    height: 900,
  },
] as const;

function getWordmark(container: Locator) {
  return container.locator('[class*="tronosa-wordmark.svg"]');
}

async function expectRenderedWordmark(wordmark: Locator) {
  await expect(wordmark).toBeVisible();

  await expect(wordmark).toHaveAttribute("aria-hidden", "true");

  const appearance = await wordmark.evaluate((element) => {
    const style = window.getComputedStyle(element);
    const bounds = element.getBoundingClientRect();

    return {
      width: bounds.width,
      height: bounds.height,
      maskImage: style.maskImage,
      maskSize: style.maskSize,
      maskRepeat: style.maskRepeat,
      backgroundColor: style.backgroundColor,
      color: style.color,
    };
  });

  expect(appearance.width).toBeGreaterThan(0);
  expect(appearance.height).toBeGreaterThan(0);

  expect(appearance.maskImage).toContain(WORDMARK_PATH);
  expect(appearance.maskSize).toBe("contain");
  expect(appearance.maskRepeat).toBe("no-repeat");

  expect(appearance.backgroundColor).toBe(appearance.color);
}

test.describe("Brand wordmark asset", () => {
  test("serves a valid local SVG asset", async ({ request }) => {
    const response = await request.get(WORDMARK_PATH);

    expect(response.status()).toBe(200);

    expect(response.headers()["content-type"]).toContain("image/svg+xml");

    const source = await response.text();

    expect(source).toContain("<svg");
    expect(source).toContain("viewBox=");
    expect(source).toContain("<path");
    expect(source).toContain("</svg>");
  });

  test("does not depend on ImageKit for rendering the header logo", async ({
    page,
  }) => {
    await page.route("https://ik.imagekit.io/**", (route) => route.abort());

    const response = await page.goto("/kontakt");

    expect(response?.ok()).toBe(true);

    const header = page.locator("[data-site-header]");
    const wordmark = getWordmark(header);

    await expectRenderedWordmark(wordmark);
  });
});

for (const route of routes) {
  test.describe(`Brand wordmark — ${route.locale}`, () => {
    for (const viewport of viewports) {
      test.describe(viewport.name, () => {
        test.use({
          viewport: {
            width: viewport.width,
            height: viewport.height,
          },
        });

        test("renders the header wordmark", async ({ page }) => {
          const response = await page.goto(route.home);

          expect(response?.ok()).toBe(true);

          const header = page.locator("[data-site-header]");
          const wordmark = getWordmark(header);

          await expect(wordmark).toHaveCount(1);

          await expectRenderedWordmark(wordmark);
        });

        test("keeps the home link accessible", async ({ page }) => {
          const response = await page.goto(route.home);

          expect(response?.ok()).toBe(true);

          const header = page.locator("[data-site-header]");

          const homeLink = header.getByRole("link").filter({
            has: page.locator('[class*="tronosa-wordmark.svg"]'),
          });

          await expect(homeLink).toHaveCount(1);
          await expect(homeLink).toBeVisible();
          await expect(homeLink).toHaveAccessibleName(/\S+/);

          const href = await homeLink.getAttribute("href");

          expect(href).not.toBeNull();

          expect(href?.replace(/\/$/, "")).toBe(route.home.replace(/\/$/, ""));
        });
        test("keeps the wordmark inside the header", async ({ page }) => {
          await page.goto(route.home);

          const header = page.locator("[data-site-header]");
          const wordmark = getWordmark(header);

          await expect(wordmark).toBeVisible();

          const bounds = await wordmark.boundingBox();
          const headerBounds = await header.boundingBox();

          if (!bounds || !headerBounds) {
            throw new Error("Unable to measure header wordmark.");
          }

          expect(bounds.x).toBeGreaterThanOrEqual(headerBounds.x - 1);

          expect(bounds.y).toBeGreaterThanOrEqual(headerBounds.y - 1);

          expect(bounds.x + bounds.width).toBeLessThanOrEqual(
            headerBounds.x + headerBounds.width + 1,
          );

          expect(bounds.y + bounds.height).toBeLessThanOrEqual(
            headerBounds.y + headerBounds.height + 1,
          );

          expect(bounds.x + bounds.width).toBeLessThanOrEqual(
            viewport.width + 1,
          );
        });

        test("does not introduce horizontal header overflow", async ({
          page,
        }) => {
          await page.goto(route.home);

          const header = page.locator("[data-site-header]");

          const dimensions = await header.evaluate((element) => ({
            clientWidth: element.clientWidth,
            scrollWidth: element.scrollWidth,
          }));

          expect(dimensions.scrollWidth).toBeLessThanOrEqual(
            dimensions.clientWidth + 1,
          );
        });

        test("renders the decorative homepage wordmark", async ({ page }) => {
          await page.goto(route.home);

          const wordmarks = getWordmark(page.locator("body"));

          expect(await wordmarks.count()).toBeGreaterThanOrEqual(2);

          const decorativeWordmark = wordmarks.nth(1);

          await expectRenderedWordmark(decorativeWordmark);
        });

        test("adapts the logo color to the page appearance", async ({
          page,
        }) => {
          await page.goto(route.home);

          const header = page.locator("[data-site-header]");
          const wordmark = getWordmark(header);

          await expectRenderedWordmark(wordmark);

          const heroColor = await wordmark.evaluate(
            (element) => window.getComputedStyle(element).color,
          );

          await page.goto(route.contact);

          await expectRenderedWordmark(wordmark);

          const standardColor = await wordmark.evaluate(
            (element) => window.getComputedStyle(element).color,
          );

          expect(heroColor).not.toBe(standardColor);
        });
      });
    }
  });
}
