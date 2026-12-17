import { expect, test, type Request, type Response } from "@playwright/test";

import { getContentTestRoutes } from "../../shared/routes";

type NetworkRequestEntry = {
  origin: string;
  hostname: string;
  method: string;
  resourceType: string;
  thirdParty: boolean;
  hasCookieHeader: boolean | null;
  status: number | null;
  setCookieNames: string[];
  failure: string | null;
  inspectionErrors: string[];
};

const contentRoutes = getContentTestRoutes();

const NETWORK_OBSERVATION_MS = 3_000;

test.describe("Third-party network audit @privacy", () => {
  for (const route of contentRoutes) {
    test(`audits network requests ${route.pathname}`, async ({
      page,
      context,
      baseURL,
    }, testInfo) => {
      if (!baseURL) {
        throw new Error("Playwright baseURL is not configured.");
      }

      const applicationOrigin = new URL(baseURL).origin;

      const requests = new Map<Request, NetworkRequestEntry>();

      const pendingInspections = new Set<Promise<void>>();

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

        const entry: NetworkRequestEntry = {
          origin: url.origin,
          hostname: url.hostname,
          method: request.method(),
          resourceType: request.resourceType(),
          thirdParty: url.origin !== applicationOrigin,
          hasCookieHeader: null,
          status: null,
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

        if (entry) {
          entry.failure =
            request.failure()?.errorText ?? "Unknown network error";
        }
      }

      context.on("request", handleRequest);
      context.on("response", handleResponse);
      context.on("requestfailed", handleRequestFailure);

      try {
        const response = await page.goto(route.pathname);

        expect(response?.status()).toBe(route.expectedStatus);

        await page.waitForLoadState("load");

        await expect(page.getByRole("main")).toBeVisible();

        // Intentional observation window for delayed network requests.
        await new Promise<void>((resolve) => {
          setTimeout(resolve, NETWORK_OBSERVATION_MS);
        });
      } finally {
        context.off("request", handleRequest);
        context.off("response", handleResponse);
        context.off("requestfailed", handleRequestFailure);

        await Promise.allSettled([...pendingInspections]);
      }

      const networkRequests = Array.from(requests.values());

      const thirdPartyRequests = networkRequests.filter(
        (request) => request.thirdParty,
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

      const thirdPartyDomains = Array.from(
        new Set(thirdPartyRequests.map((request) => request.hostname)),
      ).sort();

      const cookies = await context.cookies();

      const report = {
        route: {
          pathname: route.pathname,
          locale: route.locale,
          kind: route.kind,
        },
        browser: testInfo.project.name,
        collectedAt: new Date().toISOString(),
        observationWindowMs: NETWORK_OBSERVATION_MS,
        summary: {
          totalRequests: networkRequests.length,
          firstPartyRequests:
            networkRequests.length - thirdPartyRequests.length,
          thirdPartyRequests: thirdPartyRequests.length,
          uniqueThirdPartyDomains: thirdPartyDomains.length,
          requestsWithCookieHeader: cookieRequests.length,
          responsesWithSetCookieHeader: cookieResponses.length,
          storedCookies: cookies.length,
          failedRequests: failedRequests.length,
          unsuccessfulResponses: unsuccessfulResponses.length,
          incompleteRequests: incompleteRequests.length,
          inspectionErrors: inspectionErrors.length,
        },
        thirdPartyDomains,
        thirdPartyRequests,
        cookieRequests,
        cookieResponses,
        storedCookies: cookies.map(({ name, domain, path }) => ({
          name,
          domain,
          path,
        })),
        failedRequests,
        unsuccessfulResponses,
        incompleteRequests,
        inspectionErrors,
      };

      const serializedReport = JSON.stringify(report, null, 2);

      await testInfo.attach("privacy-network-audit", {
        body: serializedReport,
        contentType: "application/json",
      });

      console.log(
        `\n[Privacy Network Audit] ${route.pathname}\n${serializedReport}\n`,
      );
    });
  }
});
