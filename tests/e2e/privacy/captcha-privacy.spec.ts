import {
  expect,
  test,
  type Cookie,
  type Locator,
  type Page,
} from "@playwright/test";

import { getSectionTestRoutes } from "../../shared/routes";

const CAPTCHA_ACTIVATION_LABELS = {
  "sr-Latn": "Pokrenite sigurnosnu proveru",
  "sr-Cyrl": "Покрените сигурносну проверу",
  en: "Start security verification",
} as const;

const HCAPTCHA_DOMAIN = /(^|\.)hcaptcha\.com$/i;

const OBSERVATION_PERIOD_MS = 2000;

const WEB3FORMS_URL = "https://api.web3forms.com/submit";

const contactRoutes = getSectionTestRoutes("contact-form").map((route) => ({
  ...route,
  formType: "contact" as const,
}));

const businessRoutes = getSectionTestRoutes("business-inquiry-form").map(
  (route) => ({
    ...route,
    formType: "business" as const,
  }),
);

const routes = [...contactRoutes, ...businessRoutes];

type PrivacyRoute = (typeof routes)[number];

type CaptchaRequest = {
  url: string;
  method: string;
  resourceType: string;
  phase: string;
};

type PrivacySnapshot = {
  phase: string;
  cookies: Cookie[];
  storage: {
    localStorage: string[];
    sessionStorage: string[];
  };
};

function isCaptchaRequest(url: string): boolean {
  try {
    return HCAPTCHA_DOMAIN.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

function isCaptchaCookie(domain: string): boolean {
  return HCAPTCHA_DOMAIN.test(domain.replace(/^\./, ""));
}

function getForm(page: Page, route: PrivacyRoute): Locator {
  if (route.formType === "contact") {
    return page.locator("[data-contact-form]").getByRole("form");
  }

  return page.locator("form[data-business-inquiry-client]");
}

function getActivationButton(form: Locator, route: PrivacyRoute): Locator {
  return form.getByRole("button", {
    name: CAPTCHA_ACTIVATION_LABELS[route.locale],
    exact: true,
  });
}

function getSubmitButton(form: Locator): Locator {
  return form.locator('button[type="submit"]');
}

async function captureSnapshot(
  page: Page,
  phase: string,
): Promise<PrivacySnapshot> {
  const cookies = await page.context().cookies();

  const storage = await page.evaluate(() => ({
    localStorage: Object.keys(window.localStorage),
    sessionStorage: Object.keys(window.sessionStorage),
  }));

  return {
    phase,
    cookies,
    storage,
  };
}

async function expectNoCaptchaActivity(page: Page, requests: CaptchaRequest[]) {
  // Intentional observation window for delayed third-party activity.
  await new Promise<void>((resolve) => {
    setTimeout(resolve, OBSERVATION_PERIOD_MS);
  });

  expect(requests).toHaveLength(0);

  const cookies = await page.context().cookies();

  expect(cookies.filter((cookie) => isCaptchaCookie(cookie.domain))).toEqual(
    [],
  );
}

async function fillFormFields(form: Locator, route: PrivacyRoute) {
  const values: Record<string, string> =
    route.formType === "contact"
      ? {
          name: "Privacy Audit",
          email: "privacy-audit@example.com",
          subject: "Privacy verification",
          message: "Automated privacy verification. Do not submit.",
        }
      : {
          company: "Privacy Audit Company",
          name: "Privacy Audit",
          email: "privacy-audit@example.com",
          phone: "+381601234567",
          city: "Novi Sad",
          message: "Automated privacy verification. Do not submit.",
        };

  for (const [name, value] of Object.entries(values)) {
    const field = form.locator(`[name="${name}"]:is(input, textarea)`);

    await expect(field).toHaveCount(1);
    await expect(field).toBeEnabled();

    await field.fill(value);

    await expect(field).toHaveValue(value);
  }
}

async function expectEmptyStorage(snapshot: PrivacySnapshot) {
  expect(snapshot.storage.localStorage).toEqual([]);

  expect(snapshot.storage.sessionStorage).toEqual([]);
}

test.describe("hCaptcha privacy audit @privacy", () => {
  for (const route of routes) {
    test(`${route.locale} ${route.pathname} — explicit CAPTCHA activation`, async ({
      page,
    }, testInfo) => {
      test.setTimeout(90_000);

      const requests: CaptchaRequest[] = [];

      const submissions: string[] = [];

      const snapshots: PrivacySnapshot[] = [];

      let phase = "initial-load";

      page.on("request", (request) => {
        if (!isCaptchaRequest(request.url())) {
          return;
        }

        requests.push({
          url: request.url(),
          method: request.method(),
          resourceType: request.resourceType(),
          phase,
        });
      });

      // Prevent accidental email submission during the privacy audit.
      await page.route(WEB3FORMS_URL, async (requestRoute) => {
        submissions.push(requestRoute.request().method());

        await requestRoute.abort();
      });

      try {
        await page.context().clearCookies();

        const response = await page.goto(route.pathname, {
          waitUntil: "load",
        });

        expect(response?.status()).toBe(route.expectedStatus);

        const form = getForm(page, route);

        await expect(form).toHaveCount(1);
        await expect(form).toBeVisible();

        const activationButton = getActivationButton(form, route);

        const submitButton = getSubmitButton(form);

        await expect(activationButton).toBeVisible();
        await expect(activationButton).toBeEnabled();

        await expect(submitButton).toBeDisabled();

        // Phase 1: Initial page load.

        await expectNoCaptchaActivity(page, requests);

        const initialSnapshot = await captureSnapshot(page, phase);

        snapshots.push(initialSnapshot);

        expect(initialSnapshot.cookies).toEqual([]);

        await expectEmptyStorage(initialSnapshot);

        // Phase 2: User focuses a form field.

        phase = "field-focus";

        const firstFieldName =
          route.formType === "contact" ? "name" : "company";

        const firstField = form.locator(`input[name="${firstFieldName}"]`);

        await firstField.focus();

        await expect(firstField).toBeFocused();

        await expectNoCaptchaActivity(page, requests);

        const focusSnapshot = await captureSnapshot(page, phase);

        snapshots.push(focusSnapshot);

        expect(focusSnapshot.cookies).toEqual([]);

        await expectEmptyStorage(focusSnapshot);

        // Phase 3: User fills the form.

        phase = "form-interaction";

        await fillFormFields(form, route);

        await expect(activationButton).toBeVisible();

        await expect(submitButton).toBeDisabled();

        await expectNoCaptchaActivity(page, requests);

        const interactionSnapshot = await captureSnapshot(page, phase);

        snapshots.push(interactionSnapshot);

        expect(interactionSnapshot.cookies).toEqual([]);

        await expectEmptyStorage(interactionSnapshot);

        // Phase 4: Attempted submission without activation.

        phase = "unverified-submission";

        await form.evaluate((element) => {
          (element as HTMLFormElement).requestSubmit();
        });

        await expect(submitButton).toBeDisabled();

        await expect(activationButton).toBeVisible();

        await expectNoCaptchaActivity(page, requests);

        expect(submissions).toEqual([]);

        const submissionSnapshot = await captureSnapshot(page, phase);

        snapshots.push(submissionSnapshot);

        expect(submissionSnapshot.cookies).toEqual([]);

        await expectEmptyStorage(submissionSnapshot);

        // Phase 5: Explicit user activation.

        phase = "explicit-activation";

        await activationButton.click();

        await expect(activationButton).toHaveCount(0);

        await expect
          .poll(() => requests.length, {
            timeout: 20_000,
            message: "hCaptcha must load after explicit activation.",
          })
          .toBeGreaterThan(0);

        const captchaFrame = form.locator('iframe[src*="hcaptcha.com"]');

        await expect(captchaFrame.first()).toBeVisible({
          timeout: 30_000,
        });

        await expect(submitButton).toBeDisabled();

        await new Promise<void>((resolve) => {
          setTimeout(resolve, OBSERVATION_PERIOD_MS);
        });

        const activationSnapshot = await captureSnapshot(page, phase);

        snapshots.push(activationSnapshot);

        expect(
          requests.every((request) => request.phase === "explicit-activation"),
        ).toBe(true);

        expect(submissions).toEqual([]);

        // Record observed cookies without requiring third-party
        // cookies to exist in every browser environment.

        const observedCaptchaCookies = activationSnapshot.cookies.filter(
          (cookie) => isCaptchaCookie(cookie.domain),
        );

        console.log(
          JSON.stringify({
            route: route.pathname,
            locale: route.locale,
            formType: route.formType,
            requestsBeforeActivation: requests.filter(
              (request) => request.phase !== "explicit-activation",
            ).length,
            requestsAfterActivation: requests.length,
            observedCaptchaCookies: observedCaptchaCookies.map((cookie) => ({
              name: cookie.name,
              domain: cookie.domain,
              path: cookie.path,
              expires: cookie.expires,
              httpOnly: cookie.httpOnly,
              secure: cookie.secure,
              sameSite: cookie.sameSite,
            })),
            web3FormsRequests: submissions.length,
          }),
        );
      } finally {
        await testInfo.attach("captcha-privacy-audit.json", {
          contentType: "application/json",
          body: JSON.stringify(
            {
              route: route.pathname,
              locale: route.locale,
              formType: route.formType,
              requests,
              submissions,
              snapshots: snapshots.map((snapshot) => ({
                phase: snapshot.phase,
                storage: snapshot.storage,
                cookies: snapshot.cookies.map((cookie) => ({
                  name: cookie.name,
                  domain: cookie.domain,
                  path: cookie.path,
                  expires: cookie.expires,
                  httpOnly: cookie.httpOnly,
                  secure: cookie.secure,
                  sameSite: cookie.sameSite,
                })),
              })),
            },
            null,
            2,
          ),
        });
      }
    });
  }
});
