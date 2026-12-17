import { expect, test, type Locator, type Page } from "@playwright/test";

import { HCAPTCHA_TEST_TOKEN, mockHCaptcha } from "../../shared/mocks/hcaptcha";

import { getSectionTestRoutes } from "../../shared/routes";

const WEB3FORMS_URL = "https://api.web3forms.com/submit";

const CAPTCHA_ACTIVATION_LABELS = {
  "sr-Latn": "Pokrenite sigurnosnu proveru",
  "sr-Cyrl": "Покрените сигурносну проверу",
  en: "Start security verification",
} as const;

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

const CONTACT_VALUES = {
  name: "Privacy Audit",
  email: "privacy-audit@example.com",
  subject: "Privacy verification",
  message: "Synthetic contact form privacy audit message.",
} as const;

const BUSINESS_VALUES = {
  company: "Privacy Audit Company",
  name: "Privacy Audit",
  email: "privacy-audit@example.com",
  phone: "+381601234567",
  city: "Novi Sad",
  message: "Synthetic business inquiry privacy audit message.",
} as const;

const EXPECTED_PAYLOAD_KEYS = [
  "access_key",
  "name",
  "email",
  "subject",
  "message",
  "h-captcha-response",
].sort();

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

type PrivacySnapshot = {
  phase: string;
  cookies: {
    name: string;
    domain: string;
    httpOnly: boolean;
    secure: boolean;
  }[];
  localStorage: string[];
  sessionStorage: string[];
};

type Submission = {
  method: string;
  contentType: string;
  payload: Record<string, unknown>;
};

type ObservedRequest = {
  method: string;
  phase: string;
};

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
    cookies: cookies.map((cookie) => ({
      name: cookie.name,
      domain: cookie.domain,
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
    })),
    ...storage,
  };
}

function expectEmptyStorage(snapshot: PrivacySnapshot) {
  expect(snapshot.cookies).toEqual([]);
  expect(snapshot.localStorage).toEqual([]);
  expect(snapshot.sessionStorage).toEqual([]);
}

async function mockWeb3Forms(page: Page) {
  const submissions: Submission[] = [];

  await page.route(WEB3FORMS_URL, async (route) => {
    const request = route.request();

    if (request.method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: CORS_HEADERS,
      });

      return;
    }

    if (request.method() !== "POST") {
      await route.abort();

      return;
    }

    submissions.push({
      method: request.method(),
      contentType: request.headers()["content-type"] ?? "",
      payload: request.postDataJSON() as Record<string, unknown>,
    });

    await route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
      }),
    });
  });

  return submissions;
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

async function navigateToForm(
  page: Page,
  route: PrivacyRoute,
): Promise<Locator> {
  const response = await page.goto(route.pathname);

  expect(response?.status()).toBe(route.expectedStatus);

  const form = getForm(page, route);

  await expect(form).toHaveCount(1);
  await expect(form).toBeVisible();

  await expect(getActivationButton(form, route)).toBeEnabled();

  await expect(getSubmitButton(form)).toBeDisabled();

  return form;
}

async function fillFields(page: Page, form: Locator, route: PrivacyRoute) {
  const values =
    route.formType === "contact" ? CONTACT_VALUES : BUSINESS_VALUES;

  for (const [name, value] of Object.entries(values)) {
    const field = form.locator(`[name="${name}"]:is(input, textarea)`);

    await expect(field).toHaveCount(1);
    await expect(field).toBeEnabled();

    await field.fill(value);

    await expect(field).toHaveValue(value);
  }

  if (route.formType === "business") {
    const fixedPartnership = form.locator('input[id$="-partnershipType"]');

    if (await fixedPartnership.count()) {
      await expect(fixedPartnership).toHaveCount(1);

      await expect(fixedPartnership).toHaveAttribute("readonly", "");

      return;
    }

    const partnershipSelect = form.getByRole("combobox");

    await expect(partnershipSelect).toHaveCount(1);

    await partnershipSelect.click();

    const option = page.getByRole("option").first();

    await expect(option).toBeVisible();

    await option.click();
  }
}

async function attemptImplicitSubmission(form: Locator) {
  await form.evaluate((element) => {
    (element as HTMLFormElement).requestSubmit();
  });
}

async function expectFieldsCleared(form: Locator, route: PrivacyRoute) {
  const values =
    route.formType === "contact" ? CONTACT_VALUES : BUSINESS_VALUES;

  for (const name of Object.keys(values)) {
    await expect(
      form.locator(`[name="${name}"]:is(input, textarea)`),
    ).toHaveValue("");
  }
}

function expectMinimalPayload(submission: Submission, route: PrivacyRoute) {
  expect(submission.method).toBe("POST");

  expect(submission.contentType).toContain("application/json");

  expect(Object.keys(submission.payload).sort()).toEqual(EXPECTED_PAYLOAD_KEYS);

  expect(submission.payload.access_key).toEqual(
    expect.stringMatching(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    ),
  );

  expect(submission.payload["h-captcha-response"]).toBe(HCAPTCHA_TEST_TOKEN);

  if (route.formType === "contact") {
    expect(submission.payload).toEqual(expect.objectContaining(CONTACT_VALUES));

    return;
  }

  expect(submission.payload.name).toBe(BUSINESS_VALUES.name);

  expect(submission.payload.email).toBe(BUSINESS_VALUES.email);

  expect(submission.payload.subject).toEqual(
    expect.stringMatching(/^\[Business Inquiry\] .+/),
  );

  const message = submission.payload.message;

  expect(typeof message).toBe("string");

  expect(message).toContain(`Company: ${BUSINESS_VALUES.company}`);

  expect(message).toContain(`Contact person: ${BUSINESS_VALUES.name}`);

  expect(message).toContain(`Email: ${BUSINESS_VALUES.email}`);

  expect(message).toContain(`Phone: ${BUSINESS_VALUES.phone}`);

  expect(message).toContain(`City: ${BUSINESS_VALUES.city}`);

  expect(message).toEqual(expect.stringMatching(/Partnership type: .+/));

  expect(message).toContain(BUSINESS_VALUES.message);
}

test.describe("Web3Forms privacy audit @privacy", () => {
  for (const route of routes) {
    test(`${route.locale} ${route.pathname} — verified data submission`, async ({
      page,
    }, testInfo) => {
      test.setTimeout(60_000);

      const captcha = await mockHCaptcha(page);

      const submissions = await mockWeb3Forms(page);

      const snapshots: PrivacySnapshot[] = [];

      const requests: ObservedRequest[] = [];

      let phase = "initial-load";

      page.on("request", (request) => {
        if (new URL(request.url()).hostname === "api.web3forms.com") {
          requests.push({
            method: request.method(),
            phase,
          });
        }
      });

      async function recordSnapshot() {
        const snapshot = await captureSnapshot(page, phase);

        snapshots.push(snapshot);

        expectEmptyStorage(snapshot);
      }

      try {
        const form = await navigateToForm(page, route);

        const submit = getSubmitButton(form);

        const activationButton = getActivationButton(form, route);

        // Phase 1: Initial page load.

        await recordSnapshot();

        expect(submissions).toHaveLength(0);
        expect(requests).toHaveLength(0);

        expect(captcha.scriptRequests).toHaveLength(0);

        // Phase 2: Form interaction without CAPTCHA.

        phase = "form-interaction";

        await fillFields(page, form, route);

        await expect(submit).toBeDisabled();

        await expect(activationButton).toBeVisible();

        expect(captcha.scriptRequests).toHaveLength(0);
        expect(submissions).toHaveLength(0);
        expect(requests).toHaveLength(0);

        await recordSnapshot();

        // Phase 3: Attempted submission before verification.

        phase = "unverified-submission";

        await attemptImplicitSubmission(form);

        await expect(submit).toBeDisabled();

        await expect(captcha.widget).toHaveCount(0);

        expect(submissions).toHaveLength(0);
        expect(requests).toHaveLength(0);

        await recordSnapshot();

        // Phase 4: Explicit CAPTCHA activation.

        phase = "captcha-activation";

        await activationButton.click();

        await expect(captcha.widget).toBeVisible();

        await expect(submit).toBeDisabled();

        await attemptImplicitSubmission(form);

        expect(submissions).toHaveLength(0);
        expect(requests).toHaveLength(0);

        await recordSnapshot();

        // Phase 5: Successful CAPTCHA verification.
        // Verification must not automatically submit user data.

        phase = "captcha-verified";

        await captcha.verify.click();

        await expect(submit).toBeEnabled();

        expect(submissions).toHaveLength(0);
        expect(requests).toHaveLength(0);

        await recordSnapshot();

        // Phase 6: Explicit verified submission.

        phase = "verified-submission";

        await submit.click();

        await expect.poll(() => submissions.length).toBe(1);

        expectMinimalPayload(submissions[0], route);

        await expectFieldsCleared(form, route);

        await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

        await expect(submit).toBeDisabled();

        await recordSnapshot();

        // Phase 7: Prevent submission with a reused token.

        phase = "post-submission";

        await fillFields(page, form, route);

        await attemptImplicitSubmission(form);

        await expect(submit).toBeDisabled();

        expect(submissions).toHaveLength(1);

        expect(
          requests.filter((request) => request.method === "POST"),
        ).toHaveLength(1);

        expect(
          requests.every((request) => request.phase === "verified-submission"),
        ).toBe(true);

        await recordSnapshot();
      } finally {
        // Never include access keys, tokens or submitted
        // personal data values in the audit attachment.

        const report = {
          route: route.pathname,
          locale: route.locale,
          formType: route.formType,
          mockedHCaptcha: true,
          mockedWeb3Forms: true,
          requests,
          submissionCount: submissions.length,
          submissions: submissions.map((submission) => ({
            method: submission.method,
            contentType: submission.contentType,
            payloadKeys: Object.keys(submission.payload).sort(),
          })),
          snapshots,
        };

        await testInfo.attach("web3forms-privacy-audit.json", {
          contentType: "application/json",
          body: JSON.stringify(report, null, 2),
        });

        console.log(
          JSON.stringify({
            route: route.pathname,
            locale: route.locale,
            formType: route.formType,
            submissions: submissions.length,
            snapshots: snapshots.length,
            requestsBeforeVerifiedSubmission: requests.filter(
              (request) => request.phase !== "verified-submission",
            ).length,
          }),
        );
      }
    });
  }
});
