import {
  expect,
  test,
  type BrowserContext,
  type Locator,
  type Page,
  type Request,
  type Response,
} from "@playwright/test";

import { getSectionTestRoutes } from "../../shared/routes";

const MAP_HOSTNAME = "tiles.openfreemap.org";

const OBSERVATION_WINDOW_MS = 2_000;

const ACTION_TIMEOUT_MS = 5_000;

const MARKER_SEARCH_TIMEOUT_MS = 10_000;

const NETWORK_INSPECTION_TIMEOUT_MS = 5_000;

const routes = getSectionTestRoutes("distribution-map");

const viewportConfigurations = [
  {
    name: "desktop",
    viewport: {
      width: 1280,
      height: 720,
    },
    requiresActivation: false,
  },
  {
    name: "mobile",
    viewport: {
      width: 390,
      height: 844,
    },
    requiresActivation: true,
  },
] as const;

type MapNetworkEntry = {
  phase: string;
  hostname: string;
  method: string;
  resourceType: string;
  status: number | null;
  hasCookieHeader: boolean | null;
  setCookieNames: string[];
  failure: string | null;
  inspectionErrors: string[];
};

type CookieMetadata = {
  name: string;
  domain: string;
  path: string;
  expires: number;
  httpOnly: boolean;
  secure: boolean;
  sameSite: string;
};

type PrivacySnapshot = Awaited<ReturnType<typeof collectPrivacySnapshot>>;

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

async function collectCookies(
  context: BrowserContext,
): Promise<CookieMetadata[]> {
  const cookies = await context.cookies();

  return cookies.map(
    ({ name, domain, path, expires, httpOnly, secure, sameSite }) => ({
      name,
      domain,
      path,
      expires,
      httpOnly,
      secure,
      sameSite,
    }),
  );
}

async function collectPrivacySnapshot(page: Page, context: BrowserContext) {
  const cookies = await withTimeout(
    collectCookies(context),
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
    cookies,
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

async function findActionableMarker(mapPanel: Locator): Promise<Locator> {
  const markers = mapPanel.locator(".distribution-map__marker");

  await expect(markers.first()).toBeAttached({
    timeout: ACTION_TIMEOUT_MS,
  });

  const deadline = Date.now() + MARKER_SEARCH_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const markerCount = await markers.count();

    for (let index = 0; index < markerCount; index++) {
      const remainingTime = deadline - Date.now();

      if (remainingTime <= 0) {
        break;
      }

      const marker = markers.nth(index);

      const isInsideMap = await marker
        .evaluate((element) => {
          const panel = element.closest(".distribution-map__map-panel");

          if (!panel) {
            return false;
          }

          const markerBounds = element.getBoundingClientRect();

          const panelBounds = panel.getBoundingClientRect();

          if (markerBounds.width === 0 || markerBounds.height === 0) {
            return false;
          }

          const centerX = markerBounds.left + markerBounds.width / 2;

          const centerY = markerBounds.top + markerBounds.height / 2;

          const insidePanel =
            centerX >= panelBounds.left &&
            centerX <= panelBounds.right &&
            centerY >= panelBounds.top &&
            centerY <= panelBounds.bottom;

          const insideViewport =
            centerX >= 0 &&
            centerX < window.innerWidth &&
            centerY >= 0 &&
            centerY < window.innerHeight;

          if (!insidePanel || !insideViewport) {
            return false;
          }

          const hitTarget = document.elementFromPoint(centerX, centerY);

          return Boolean(
            hitTarget && (hitTarget === element || element.contains(hitTarget)),
          );
        })
        .catch(() => false);

      if (!isInsideMap) {
        continue;
      }

      try {
        await marker.click({
          trial: true,
          timeout: Math.min(750, Math.max(1, deadline - Date.now())),
        });

        return marker;
      } catch {
        // Continue searching for an actionable marker.
      }
    }

    await observeNetwork(200);
  }

  throw new Error("No actionable distribution map marker was found.");
}

test.describe("Distribution map privacy audit @privacy", () => {
  for (const route of routes) {
    for (const configuration of viewportConfigurations) {
      test(`${configuration.name} ${route.pathname}`, async ({
        page,
        context,
        baseURL,
      }, testInfo) => {
        test.setTimeout(90_000);

        page.setDefaultTimeout(ACTION_TIMEOUT_MS);

        page.setDefaultNavigationTimeout(15_000);

        if (!baseURL) {
          throw new Error("Playwright baseURL is not configured.");
        }

        const applicationOrigin = new URL(baseURL).origin;

        let phase = "initial-navigation";

        let auditError: string | null = null;

        let networkInspectionCompleted = true;

        let remainingCookies: CookieMetadata[] | null = null;

        const requests = new Map<Request, MapNetworkEntry>();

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

          if (
            !["http:", "https:"].includes(url.protocol) ||
            url.origin === applicationOrigin
          ) {
            return;
          }

          const entry: MapNetworkEntry = {
            phase,
            hostname: url.hostname,
            method: request.method(),
            resourceType: request.resourceType(),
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
                entry.inspectionErrors.push(
                  "Unable to inspect request headers.",
                );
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

          entry.failure =
            request.failure()?.errorText ?? "Unknown network error";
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

        await page.setViewportSize(configuration.viewport);

        context.on("request", handleRequest);

        context.on("response", handleResponse);

        context.on("requestfailed", handleRequestFailure);

        const section = page.locator(".distribution-map");

        const mapPanel = section.locator(".distribution-map__map-panel");

        const controls = mapPanel.locator(".distribution-map__controls");

        const canvas = mapPanel.locator("canvas.maplibregl-canvas");

        const controlButtons = controls.getByRole("button");

        const popup = mapPanel.locator(".distribution-map__popup");

        let selectedMarker: Locator | null = null;

        try {
          await runPhase("initial-navigation", async () => {
            const response = await page.goto(route.pathname);

            expect(response?.status()).toBe(route.expectedStatus);

            await expect(section).toHaveCount(1);

            await mapPanel.scrollIntoViewIfNeeded({
              timeout: ACTION_TIMEOUT_MS,
            });

            await expect(mapPanel).toBeVisible();

            await observeNetwork();

            await captureSnapshot("beforeActivation");

            if (configuration.requiresActivation) {
              await expect(mapPanel).toHaveAttribute(
                "data-map-activated",
                "false",
              );

              const prematureRequests = Array.from(requests.values()).filter(
                (request) => request.hostname === MAP_HOSTNAME,
              );

              expect(prematureRequests).toHaveLength(0);
            }
          });

          if (configuration.requiresActivation) {
            await runPhase("map-activation", async () => {
              await mapPanel.getByRole("button").click({
                timeout: ACTION_TIMEOUT_MS,
              });
            });
          }

          await runPhase("map-initialization", async () => {
            await expect(mapPanel).toHaveAttribute(
              "data-map-activated",
              "true",
            );

            await expect(controls).toBeVisible({
              timeout: 20_000,
            });

            await expect(canvas).toBeVisible();

            await expect(controlButtons).toHaveCount(3);

            await observeNetwork();

            await captureSnapshot("afterInitialization");
          });

          await runPhase("zoom-in", async () => {
            await controlButtons.nth(0).click({
              timeout: ACTION_TIMEOUT_MS,
            });

            await observeNetwork();

            await captureSnapshot("afterZoomIn");
          });

          await runPhase("zoom-out", async () => {
            await controlButtons.nth(1).click({
              timeout: ACTION_TIMEOUT_MS,
            });

            await observeNetwork();

            await captureSnapshot("afterZoomOut");
          });

          await runPhase("map-pan", async () => {
            await canvas.scrollIntoViewIfNeeded({
              timeout: ACTION_TIMEOUT_MS,
            });

            const bounds = await canvas.boundingBox({
              timeout: ACTION_TIMEOUT_MS,
            });

            if (!bounds) {
              throw new Error("Unable to determine map canvas bounds.");
            }

            const viewport = page.viewportSize();

            if (!viewport) {
              throw new Error("Unable to determine viewport bounds.");
            }

            const visibleLeft = Math.max(0, bounds.x);

            const visibleTop = Math.max(0, bounds.y);

            const visibleRight = Math.min(
              viewport.width,
              bounds.x + bounds.width,
            );

            const visibleBottom = Math.min(
              viewport.height,
              bounds.y + bounds.height,
            );

            const visibleWidth = visibleRight - visibleLeft;

            const visibleHeight = visibleBottom - visibleTop;

            expect(visibleWidth).toBeGreaterThan(0);

            expect(visibleHeight).toBeGreaterThan(0);

            const startX = visibleLeft + visibleWidth * 0.35;

            const startY = visibleTop + visibleHeight * 0.6;

            await page.mouse.move(startX, startY);

            await page.mouse.down();

            try {
              await page.mouse.move(
                startX + Math.min(visibleWidth * 0.3, 150),
                startY - Math.min(visibleHeight * 0.2, 80),
                {
                  steps: 12,
                },
              );
            } finally {
              await page.mouse.up();
            }

            await observeNetwork();

            await captureSnapshot("afterPan");
          });

          await runPhase("reset-map", async () => {
            await controlButtons.nth(2).click({
              timeout: ACTION_TIMEOUT_MS,
            });

            await observeNetwork();

            await captureSnapshot("afterReset");
          });

          await runPhase("marker-interaction", async () => {
            await canvas.scrollIntoViewIfNeeded({
              timeout: ACTION_TIMEOUT_MS,
            });

            selectedMarker = await findActionableMarker(mapPanel);

            await selectedMarker.click({
              timeout: ACTION_TIMEOUT_MS,
            });

            await expect(popup).toBeVisible();

            await expect(selectedMarker).toHaveAttribute(
              "aria-expanded",
              "true",
            );

            await observeNetwork();

            await captureSnapshot("afterMarkerInteraction");
          });

          await runPhase("popup-close", async () => {
            await popup.locator(".distribution-map__popup-close").click({
              timeout: ACTION_TIMEOUT_MS,
            });

            await expect(popup).toHaveCount(0);

            if (!selectedMarker) {
              throw new Error("No marker was selected.");
            }

            await expect(selectedMarker).toHaveAttribute(
              "aria-expanded",
              "false",
            );

            await captureSnapshot("afterPopupClose");
          });

          await runPhase("navigation-away", async () => {
            await page.goto("about:blank");

            await observeNetwork(1_000);

            remainingCookies = await withTimeout(
              collectCookies(context),
              ACTION_TIMEOUT_MS,
              "Final cookie collection",
            );

            expect(remainingCookies).toHaveLength(0);
          });

          await runPhase("network-validation", async () => {
            const mapRequests = Array.from(requests.values()).filter(
              (request) => request.hostname === MAP_HOSTNAME,
            );

            expect(mapRequests.length).toBeGreaterThan(0);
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

          const mapRequests = networkRequests.filter(
            (request) => request.hostname === MAP_HOSTNAME,
          );

          const cookieRequests = networkRequests.filter(
            (request) => request.hasCookieHeader === true,
          );

          const cookieResponses = networkRequests.filter(
            (request) => request.setCookieNames.length > 0,
          );

          const failedRequests = networkRequests.filter(
            (request) => request.failure !== null,
          );

          const unsuccessfulResponses = networkRequests.filter(
            (request) => request.status !== null && request.status >= 400,
          );

          const incompleteRequests = networkRequests.filter(
            (request) => request.status === null && request.failure === null,
          );

          const inspectionErrors = networkRequests.filter(
            (request) => request.inspectionErrors.length > 0,
          );

          const uninspectedRequests = networkRequests.filter(
            (request) => request.hasCookieHeader === null,
          );

          const report = {
            route: {
              pathname: route.pathname,
              locale: route.locale,
              kind: route.kind,
            },

            browser: testInfo.project.name,

            viewport: configuration.viewport,

            device: configuration.name,

            collectedAt: new Date().toISOString(),

            lastPhase: phase,

            auditError,

            networkInspectionCompleted,

            summary: {
              totalExternalRequests: networkRequests.length,

              mapRequests: mapRequests.length,

              mapRequestsBeforeActivation: mapRequests.filter(
                (request) => request.phase === "initial-navigation",
              ).length,

              uniqueExternalDomains: Array.from(
                new Set(networkRequests.map((request) => request.hostname)),
              ).sort(),

              requestsWithCookieHeader: cookieRequests.length,

              responsesWithSetCookieHeader: cookieResponses.length,

              failedRequests: failedRequests.length,

              unsuccessfulResponses: unsuccessfulResponses.length,

              incompleteRequests: incompleteRequests.length,

              inspectionErrors: inspectionErrors.length,

              uninspectedRequests: uninspectedRequests.length,

              collectedStorageSnapshots: Object.keys(snapshots).length,

              remainingCookies:
                remainingCookies === null
                  ? null
                  : (remainingCookies as CookieMetadata[]).length,
            },

            snapshots,

            networkRequests,

            cookieRequests,

            cookieResponses,

            failedRequests,

            unsuccessfulResponses,

            incompleteRequests,

            inspectionErrors,

            uninspectedRequests,

            remainingCookies,
          };

          const serializedReport = JSON.stringify(report, null, 2);

          await testInfo.attach("privacy-map-audit", {
            body: serializedReport,
            contentType: "application/json",
          });

          console.log(
            `\n[Map Privacy Audit] ${configuration.name} ${route.pathname}\n${serializedReport}\n`,
          );

          if (auditError === null) {
            expect.soft(networkInspectionCompleted).toBe(true);

            expect.soft(cookieRequests).toHaveLength(0);

            expect.soft(cookieResponses).toHaveLength(0);

            expect.soft(inspectionErrors).toHaveLength(0);

            expect.soft(uninspectedRequests).toHaveLength(0);

            expect.soft(incompleteRequests).toHaveLength(0);
          }
        }
      });
    }
  }
});
