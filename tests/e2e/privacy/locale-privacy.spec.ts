import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type Request,
  type Response,
} from "@playwright/test";

import { defaultLocale, locales, type Locale } from "@/i18n/config";

import {
  getContentTestRoutes,
  type ContentTestRoute,
} from "../../shared/routes";

const ACTION_TIMEOUT_MS = 5_000;

const OBSERVATION_WINDOW_MS = 1_000;

const NETWORK_INSPECTION_TIMEOUT_MS = 5_000;

const contentRoutes = getContentTestRoutes();

type NetworkEntry = {
  phase: string;
  hostname: string;
  method: string;
  thirdParty: boolean;
  status: number | null;
  hasCookieHeader: boolean | null;
  setCookieNames: string[];
  failure: string | null;
  inspectionErrors: string[];
};

type LocaleTransition = {
  source: ContentTestRoute;
  target: ContentTestRoute;
};

type PrivacySnapshot = Awaited<ReturnType<typeof collectPrivacySnapshot>>;

const transitions: LocaleTransition[] = contentRoutes.flatMap((source) =>
  locales
    .filter((locale) => locale !== source.locale)
    .flatMap((locale) => {
      const target = contentRoutes.find(
        (candidate) =>
          candidate.id === source.id &&
          candidate.kind === source.kind &&
          candidate.locale === locale,
      );

      return target ? [{ source, target }] : [];
    }),
);

if (transitions.length === 0) {
  throw new Error("Locale privacy audit: no localized transitions found.");
}

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

async function observeNetwork(duration = OBSERVATION_WINDOW_MS) {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, duration);
  });
}

async function withTimeout<T>(
  operation: Promise<T>,
  timeout: number,
  description: string,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      operation,

      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error(`${description} exceeded ${timeout}ms.`));
        }, timeout);
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

async function collectPrivacySnapshot(page: Page, context: BrowserContext) {
  const cookies = await withTimeout(
    context.cookies(),
    ACTION_TIMEOUT_MS,
    "Cookie collection",
  );

  const browserStorage = await withTimeout(
    Promise.all(
      page.frames().map((frame) =>
        frame.evaluate(async () => {
          const databases = await window.indexedDB.databases();

          return {
            origin: window.location.origin,

            localStorage: Object.keys(window.localStorage).sort(),

            sessionStorage: Object.keys(window.sessionStorage).sort(),

            indexedDB: databases.map(({ name, version }) => ({
              name,
              version,
            })),

            cacheStorage:
              "caches" in window ? (await window.caches.keys()).sort() : [],
          };
        }),
      ),
    ),

    ACTION_TIMEOUT_MS,

    "Browser storage collection",
  );

  return {
    collectedAt: new Date().toISOString(),

    pathname: new URL(page.url()).pathname,

    cookies: cookies.map(
      ({ name, domain, path, expires, httpOnly, secure, sameSite }) => ({
        name,
        domain,
        path,
        expires,
        httpOnly,
        secure,
        sameSite,
      }),
    ),

    browserStorage,
  };
}

function expectEmptyPrivacySnapshot(snapshot: PrivacySnapshot) {
  expect(snapshot.cookies).toHaveLength(0);

  for (const storage of snapshot.browserStorage) {
    expect(storage.localStorage).toHaveLength(0);

    expect(storage.sessionStorage).toHaveLength(0);

    expect(storage.indexedDB).toHaveLength(0);

    expect(storage.cacheStorage).toHaveLength(0);
  }
}

async function expectLocalizedRoute(page: Page, route: ContentTestRoute) {
  await expect
    .poll(() => normalizePathname(new URL(page.url()).pathname))
    .toBe(normalizePathname(route.pathname));

  await expect(page.locator("html")).toHaveAttribute("lang", route.locale);

  await expect(page.getByRole("main")).toBeVisible();
}

function getLanguageSwitcher(page: Page) {
  return page.locator("button[data-language-switcher]").filter({
    visible: true,
  });
}

async function openLanguageSwitcher(page: Page) {
  const switcher = getLanguageSwitcher(page);

  await expect(switcher).toHaveCount(1);

  await expect(switcher).toBeEnabled();

  await switcher.click({
    timeout: ACTION_TIMEOUT_MS,
  });

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  return dialog;
}

async function expectSelectedLanguage(page: Page, locale: Locale) {
  const dialog = await openLanguageSwitcher(page);

  for (const availableLocale of locales) {
    const languageButton = dialog.locator(`button[lang="${availableLocale}"]`);

    await expect(languageButton).toHaveCount(1);

    await expect(languageButton).toHaveAttribute(
      "aria-pressed",
      String(availableLocale === locale),
    );
  }

  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();
}

test.describe("Locale privacy audit @privacy", () => {
  for (const { source, target } of transitions) {
    test(`${source.locale} to ${target.locale}: ${source.pathname}`, async ({
      page,
      context,
      baseURL,
    }, testInfo) => {
      test.setTimeout(60_000);

      page.setDefaultTimeout(ACTION_TIMEOUT_MS);

      page.setDefaultNavigationTimeout(15_000);

      if (!baseURL) {
        throw new Error("Playwright baseURL is not configured.");
      }

      const applicationOrigin = new URL(baseURL).origin;

      let phase = "initial-navigation";

      let auditError: string | null = null;

      let networkInspectionCompleted = true;

      const requests = new Map<Request, NetworkEntry>();

      const pendingInspections = new Set<Promise<void>>();

      const snapshots: Record<string, PrivacySnapshot> = {};

      function inspect(task: Promise<void>) {
        pendingInspections.add(task);

        void task.then(
          () => pendingInspections.delete(task),
          () => pendingInspections.delete(task),
        );
      }

      function handleRequest(request: Request) {
        const url = new URL(request.url());

        if (!["http:", "https:"].includes(url.protocol)) {
          return;
        }

        const entry: NetworkEntry = {
          phase,

          hostname: url.hostname,

          method: request.method(),

          thirdParty: url.origin !== applicationOrigin,

          status: null,

          hasCookieHeader: null,

          setCookieNames: [],

          failure: null,

          inspectionErrors: [],
        };

        requests.set(request, entry);

        inspect(
          request
            .headerValue("cookie")
            .then((value) => {
              entry.hasCookieHeader = Boolean(value);
            })
            .catch(() => {
              entry.inspectionErrors.push("Unable to inspect request headers.");
            }),
        );
      }

      function handleResponse(response: Response) {
        const entry = requests.get(response.request());

        if (!entry) {
          return;
        }

        entry.status = response.status();

        inspect(
          response
            .headerValues("set-cookie")
            .then((headers) => {
              entry.setCookieNames = headers
                .map((header) => {
                  const separatorIndex = header.indexOf("=");

                  return separatorIndex > 0
                    ? header.slice(0, separatorIndex).trim()
                    : "";
                })
                .filter(Boolean);
            })
            .catch(() => {
              entry.inspectionErrors.push(
                "Unable to inspect response headers.",
              );
            }),
        );
      }

      function handleRequestFailure(request: Request) {
        const entry = requests.get(request);

        if (!entry) {
          return;
        }

        entry.failure = request.failure()?.errorText ?? "Unknown network error";
      }

      async function runPhase(name: string, operation: () => Promise<void>) {
        phase = name;

        await test.step(name, operation);
      }

      async function captureSnapshot(name: string) {
        const snapshot = await collectPrivacySnapshot(page, context);

        snapshots[name] = snapshot;

        expectEmptyPrivacySnapshot(snapshot);
      }

      context.on("request", handleRequest);

      context.on("response", handleResponse);

      context.on("requestfailed", handleRequestFailure);

      try {
        await runPhase("initial-navigation", async () => {
          const response = await page.goto(source.pathname);

          expect(response?.status()).toBe(source.expectedStatus);

          await expectLocalizedRoute(page, source);

          await observeNetwork();

          await captureSnapshot("beforeLanguageSwitch");
        });

        await runPhase("open-language-switcher", async () => {
          const dialog = await openLanguageSwitcher(page);

          await expect(
            dialog.locator(`button[lang="${source.locale}"]`),
          ).toHaveAttribute("aria-pressed", "true");

          await expect(
            dialog.locator(`button[lang="${target.locale}"]`),
          ).toHaveAttribute("aria-pressed", "false");

          await captureSnapshot("afterDialogOpen");
        });

        await runPhase("language-switch", async () => {
          const dialog = page.getByRole("dialog");

          await dialog.locator(`button[lang="${target.locale}"]`).click({
            timeout: ACTION_TIMEOUT_MS,
          });

          await expect(dialog).toBeHidden();

          await expectLocalizedRoute(page, target);

          await expect(getLanguageSwitcher(page)).toBeEnabled();

          await observeNetwork();

          await captureSnapshot("afterLanguageSwitch");
        });

        await runPhase("selected-language-validation", async () => {
          await expectSelectedLanguage(page, target.locale);

          await captureSnapshot("afterSelectedLanguageValidation");
        });

        await runPhase("reload", async () => {
          const response = await page.reload();

          expect(response?.status()).toBe(target.expectedStatus);

          await expectLocalizedRoute(page, target);

          await observeNetwork();

          await captureSnapshot("afterReload");

          await expectSelectedLanguage(page, target.locale);
        });

        await runPhase("default-locale-navigation", async () => {
          const response = await page.goto("/");

          expect(response?.status()).toBe(200);

          await expect(page).toHaveURL(new URL("/", baseURL).href);

          await expect(page.locator("html")).toHaveAttribute(
            "lang",
            defaultLocale,
          );

          await observeNetwork();

          await captureSnapshot("afterDefaultLocaleNavigation");
        });
      } catch (error) {
        auditError = error instanceof Error ? error.message : String(error);

        throw error;
      } finally {
        context.off("request", handleRequest);

        context.off("response", handleResponse);

        context.off("requestfailed", handleRequestFailure);

        try {
          await withTimeout(
            Promise.allSettled([...pendingInspections]),

            NETWORK_INSPECTION_TIMEOUT_MS,

            "Network inspection",
          );
        } catch {
          networkInspectionCompleted = false;
        }

        const networkRequests = Array.from(requests.values());

        const cookieRequests = networkRequests.filter(
          (request) => request.hasCookieHeader === true,
        );

        const cookieResponses = networkRequests.filter(
          (request) => request.setCookieNames.length > 0,
        );

        const failedRequests = networkRequests.filter(
          (request) => request.failure !== null,
        );

        const inspectionErrors = networkRequests.filter(
          (request) => request.inspectionErrors.length > 0,
        );

        const uninspectedRequests = networkRequests.filter(
          (request) => request.hasCookieHeader === null,
        );

        const incompleteRequests = networkRequests.filter(
          (request) => request.status === null && request.failure === null,
        );

        const thirdPartyRequests = networkRequests.filter(
          (request) => request.thirdParty,
        );

        const detectedCookieNames = Array.from(
          new Set([
            ...cookieResponses.flatMap((request) => request.setCookieNames),

            ...Object.values(snapshots).flatMap((snapshot) =>
              snapshot.cookies.map((cookie) => cookie.name),
            ),
          ]),
        ).sort();

        const report = {
          source: {
            pathname: source.pathname,
            locale: source.locale,
            kind: source.kind,
            id: source.id,
          },

          target: {
            pathname: target.pathname,
            locale: target.locale,
            kind: target.kind,
            id: target.id,
          },

          browser: testInfo.project.name,

          collectedAt: new Date().toISOString(),

          lastPhase: phase,

          auditError,

          networkInspectionCompleted,

          summary: {
            totalRequests: networkRequests.length,

            firstPartyRequests:
              networkRequests.length - thirdPartyRequests.length,

            thirdPartyRequests: thirdPartyRequests.length,

            uniqueThirdPartyDomains: Array.from(
              new Set(thirdPartyRequests.map((request) => request.hostname)),
            ).sort(),

            requestsWithCookieHeader: cookieRequests.length,

            responsesWithSetCookieHeader: cookieResponses.length,

            detectedCookieNames,

            localeCookieDetected: detectedCookieNames.includes("NEXT_LOCALE"),

            failedRequests: failedRequests.length,

            incompleteRequests: incompleteRequests.length,

            inspectionErrors: inspectionErrors.length,

            uninspectedRequests: uninspectedRequests.length,

            collectedStorageSnapshots: Object.keys(snapshots).length,
          },

          snapshots,

          networkRequests,

          cookieRequests,

          cookieResponses,

          failedRequests,

          incompleteRequests,

          inspectionErrors,

          uninspectedRequests,
        };

        const serializedReport = JSON.stringify(report, null, 2);

        await testInfo.attach("privacy-locale-audit", {
          body: serializedReport,
          contentType: "application/json",
        });

        console.log(
          `\n[Locale Privacy Audit] ${source.pathname} -> ${target.pathname}\n${serializedReport}\n`,
        );

        if (auditError === null) {
          expect.soft(networkInspectionCompleted).toBe(true);

          expect.soft(cookieRequests).toHaveLength(0);

          expect.soft(cookieResponses).toHaveLength(0);

          expect.soft(detectedCookieNames).toHaveLength(0);

          expect.soft(inspectionErrors).toHaveLength(0);

          expect.soft(uninspectedRequests).toHaveLength(0);

          expect.soft(incompleteRequests).toHaveLength(0);
        }
      }
    });
  }
});
