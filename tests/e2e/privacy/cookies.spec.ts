import { expect, test, type Page } from "@playwright/test";

import { getContentTestRoutes } from "../../shared/routes";

const contentRoutes = getContentTestRoutes();

async function collectBrowserStorage(page: Page) {
  return Promise.all(
    page.frames().map(async (frame) => {
      try {
        const storage = await frame.evaluate(async () => {
          const localStorageKeys = Object.keys(window.localStorage);
          const sessionStorageKeys = Object.keys(window.sessionStorage);

          const indexedDBDatabases = await window.indexedDB.databases();

          const cacheStorageKeys =
            "caches" in window ? await window.caches.keys() : [];

          return {
            origin: window.location.origin,
            localStorage: localStorageKeys.sort(),
            sessionStorage: sessionStorageKeys.sort(),
            indexedDB: indexedDBDatabases.map((database) => ({
              name: database.name,
              version: database.version,
            })),
            cacheStorage: cacheStorageKeys.sort(),
          };
        });

        return {
          frameUrl: frame.url(),
          status: "collected" as const,
          storage,
        };
      } catch (error) {
        return {
          frameUrl: frame.url(),
          status: "unavailable" as const,
          reason: error instanceof Error ? error.message : String(error),
        };
      }
    }),
  );
}

test.describe("Cookie and browser storage audit @privacy", () => {
  for (const route of contentRoutes) {
    test(`audits ${route.pathname}`, async ({ page, context }, testInfo) => {
      const cookiesBeforeNavigation = await context.cookies();

      const response = await page.goto(route.pathname);

      expect(response?.status()).toBe(route.expectedStatus);

      await page.waitForLoadState("load");

      await expect(page.getByRole("main")).toBeVisible();

      const cookies = await context.cookies();

      const browserStorage = await collectBrowserStorage(page);

      const report = {
        route: {
          pathname: route.pathname,
          locale: route.locale,
          kind: route.kind,
        },
        browser: testInfo.project.name,
        collectedAt: new Date().toISOString(),
        cookies: {
          beforeNavigation: cookiesBeforeNavigation.length,
          afterNavigation: cookies.length,
          entries: cookies.map(
            ({ name, domain, path, expires, httpOnly, secure, sameSite }) => ({
              name,
              domain,
              path,
              expires,
              httpOnly,
              secure,
              sameSite,
              session: expires === -1,
            }),
          ),
        },
        browserStorage,
      };

      const serializedReport = JSON.stringify(report, null, 2);

      await testInfo.attach("privacy-audit", {
        body: serializedReport,
        contentType: "application/json",
      });

      console.log(`\n[Privacy Audit] ${route.pathname}\n${serializedReport}\n`);

      expect(cookiesBeforeNavigation).toHaveLength(0);
    });
  }
});
