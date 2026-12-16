import { expect, test, type Locator, type Page } from "@playwright/test";

import { HCAPTCHA_TEST_TOKEN, mockHCaptcha } from "../../shared/mocks/hcaptcha";

import { getSectionTestRoutes } from "../../shared/routes";

const routes = getSectionTestRoutes("contact-form");

const WEB3FORMS_URL = "https://api.web3forms.com/submit";

const VALID_VALUES = {
  name: "Marko Petrovic",
  email: "marko@example.com",
  subject: "Product information",
  message: "I would like to receive more information about your products.",
} as const;

const FIELD_NAMES = ["name", "email", "subject", "message"] as const;

const CAPTCHA_ACTIVATION_LABELS = {
  "sr-Latn": "Pokrenite sigurnosnu proveru",
  "sr-Cyrl": "Покрените сигурносну проверу",
  en: "Start security verification",
} as const;

type FieldName = (typeof FIELD_NAMES)[number];

type ContactRoute = (typeof routes)[number];

type CaptchaMock = Awaited<ReturnType<typeof mockHCaptcha>>;

type MockResponse = {
  status?: number;
  body?: Record<string, unknown>;
  networkError?: boolean;
  waitFor?: Promise<void>;
};

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

async function mockWeb3Forms(
  page: Page,
  responses: MockResponse[] = [
    {
      status: 200,
      body: {
        success: true,
      },
    },
  ],
) {
  const submissions: unknown[] = [];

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

    submissions.push(request.postDataJSON());

    const response =
      responses[Math.min(submissions.length - 1, responses.length - 1)];

    if (!response) {
      throw new Error("Missing Web3Forms mock response.");
    }

    if (response.waitFor) {
      await response.waitFor;
    }

    if (response.networkError) {
      await route.abort("failed");

      return;
    }

    await route.fulfill({
      status: response.status ?? 200,
      headers: CORS_HEADERS,
      contentType: "application/json",
      body: JSON.stringify(
        response.body ?? {
          success: false,
        },
      ),
    });
  });

  return submissions;
}

function getField(form: Locator, field: FieldName): Locator {
  return form.locator(`[name="${field}"]:is(input, textarea)`);
}

function getSubmitButton(form: Locator): Locator {
  return form.locator('button[type="submit"]');
}

function getSubmissionStatus(form: Locator): Locator {
  return form.locator(':scope > p[role="status"]');
}

function getCaptchaActivationButton(
  form: Locator,
  locale: ContactRoute["locale"],
): Locator {
  return form.getByRole("button", {
    name: CAPTCHA_ACTIVATION_LABELS[locale],
    exact: true,
  });
}

async function navigateToContactForm(
  page: Page,
  route: ContactRoute,
): Promise<Locator> {
  const response = await page.goto(route.pathname);

  expect(response?.status()).toBe(route.expectedStatus);

  const section = page.locator("[data-contact-form]");

  await expect(section).toHaveCount(1);

  const form = section.getByRole("form");

  await expect(form).toHaveCount(1);
  await expect(form).toBeVisible();

  await expect(getCaptchaActivationButton(form, route.locale)).toBeEnabled();

  await expect(getSubmitButton(form)).toBeDisabled();

  return form;
}

async function fillValidFields(form: Locator) {
  for (const field of FIELD_NAMES) {
    await getField(form, field).fill(VALID_VALUES[field]);
  }
}

async function activateCaptcha(
  form: Locator,
  route: ContactRoute,
  captcha: CaptchaMock,
) {
  const activationButton = getCaptchaActivationButton(form, route.locale);

  await expect(activationButton).toBeVisible();
  await expect(activationButton).toBeEnabled();

  await activationButton.click();

  await expect(captcha.widget).toBeVisible();
  await expect(captcha.verify).toBeVisible();

  await expect(activationButton).toHaveCount(0);

  await expect(getSubmitButton(form)).toBeDisabled();
}

async function verifyCaptcha(form: Locator, captcha: CaptchaMock) {
  await expect(captcha.widget).toBeVisible();
  await expect(captcha.verify).toBeEnabled();

  await captcha.verify.click();

  await expect(getSubmitButton(form)).toBeEnabled();
}

async function completeCaptchaVerification(
  form: Locator,
  route: ContactRoute,
  captcha: CaptchaMock,
) {
  await activateCaptcha(form, route, captcha);

  await verifyCaptcha(form, captcha);
}

async function expectPreservedValues(form: Locator) {
  for (const field of FIELD_NAMES) {
    await expect(getField(form, field)).toHaveValue(VALID_VALUES[field]);
  }
}

async function expectEmptyValues(form: Locator) {
  for (const field of FIELD_NAMES) {
    await expect(getField(form, field)).toHaveValue("");
  }
}

async function expectEditableControls(form: Locator) {
  for (const field of FIELD_NAMES) {
    await expect(getField(form, field)).toBeEnabled();
  }
}

async function expectDisabledControls(form: Locator) {
  for (const field of FIELD_NAMES) {
    await expect(getField(form, field)).toBeDisabled();
  }

  await expect(getSubmitButton(form)).toBeDisabled();
}

async function expectVerificationRequired(form: Locator) {
  await expectEditableControls(form);

  await expect(getSubmitButton(form)).toBeDisabled();

  await expect(getSubmitButton(form)).toHaveAttribute("aria-busy", "false");
}

async function attemptImplicitSubmission(form: Locator) {
  await form.evaluate((element) => {
    const form = element as HTMLFormElement;

    form.requestSubmit();
  });
}

test.describe("Contact form submission @contact", () => {
  for (const route of routes) {
    test.describe(route.pathname, () => {
      test("does not load CAPTCHA before explicit activation", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await page.waitForLoadState("load");

        expect(captcha.scriptRequests).toHaveLength(0);

        await expect(captcha.widget).toHaveCount(0);

        await expectEditableControls(form);

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(submissions).toHaveLength(0);
      });

      test("does not activate CAPTCHA during form interaction", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await getField(form, "name").focus();

        await fillValidFields(form);

        await expectPreservedValues(form);

        await expect(captcha.widget).toHaveCount(0);

        await expect(
          getCaptchaActivationButton(form, route.locale),
        ).toBeVisible();

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(captcha.scriptRequests).toHaveLength(0);

        expect(submissions).toHaveLength(0);
      });

      test("loads CAPTCHA only after explicit activation", async ({ page }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await fillValidFields(form);

        expect(captcha.scriptRequests).toHaveLength(0);

        await activateCaptcha(form, route, captcha);

        await expect.poll(() => captcha.scriptRequests.length).toBe(1);

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(submissions).toHaveLength(0);

        await expectPreservedValues(form);
      });

      test("prevents implicit submission before CAPTCHA verification", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await fillValidFields(form);

        await attemptImplicitSubmission(form);

        await expect(captcha.widget).toHaveCount(0);

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(captcha.scriptRequests).toHaveLength(0);

        expect(submissions).toHaveLength(0);

        await activateCaptcha(form, route, captcha);

        await attemptImplicitSubmission(form);

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(submissions).toHaveLength(0);

        await expectPreservedValues(form);
      });

      test("submits verified contact data with the expected payload", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await fillValidFields(form);

        await completeCaptchaVerification(form, route, captcha);

        await getSubmitButton(form).click();

        await expect.poll(() => submissions.length).toBe(1);

        expect(submissions[0]).toStrictEqual({
          access_key: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
          ),

          ...VALID_VALUES,

          "h-captcha-response": HCAPTCHA_TEST_TOKEN,
        });

        await expectEmptyValues(form);

        await expect(getSubmissionStatus(form)).toBeVisible();

        await expect(getSubmissionStatus(form)).not.toBeEmpty();

        await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

        await expectVerificationRequired(form);

        expect(submissions).toHaveLength(1);
      });

      test("disables controls during submission and prevents duplicate requests", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        let releaseRequest!: () => void;

        const pendingResponse = new Promise<void>((resolve) => {
          releaseRequest = resolve;
        });

        const submissions = await mockWeb3Forms(page, [
          {
            status: 200,

            body: {
              success: true,
            },

            waitFor: pendingResponse,
          },
        ]);

        try {
          const form = await navigateToContactForm(page, route);

          await fillValidFields(form);

          await completeCaptchaVerification(form, route, captcha);

          const submit = getSubmitButton(form);

          await submit.click();

          await expect.poll(() => submissions.length).toBe(1);

          await expectDisabledControls(form);

          await expect(submit).toHaveAttribute("aria-busy", "true");

          await attemptImplicitSubmission(form);

          await attemptImplicitSubmission(form);

          expect(submissions).toHaveLength(1);

          releaseRequest();

          await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

          await expectEmptyValues(form);

          await expectVerificationRequired(form);

          expect(submissions).toHaveLength(1);
        } finally {
          releaseRequest();
        }
      });

      const failureScenarios = [
        {
          name: "handles HTTP 429 rate limiting",

          response: {
            status: 429,

            body: {
              success: false,
            },
          },
        },
        {
          name: "handles HTTP 500 service failures",

          response: {
            status: 500,

            body: {
              success: false,
            },
          },
        },
        {
          name: "handles network failures",

          response: {
            networkError: true,
          },
        },
        {
          name: "handles rejected provider responses",

          response: {
            status: 200,

            body: {
              success: false,
            },
          },
        },
        {
          name: "handles malformed provider responses",

          response: {
            status: 200,

            body: {
              success: "true",
            },
          },
        },
      ] satisfies {
        name: string;
        response: MockResponse;
      }[];

      for (const scenario of failureScenarios) {
        test(scenario.name, async ({ page }) => {
          const captcha = await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page, [scenario.response]);

          const form = await navigateToContactForm(page, route);

          await fillValidFields(form);

          await completeCaptchaVerification(form, route, captcha);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(1);

          await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

          await expectVerificationRequired(form);

          await expectPreservedValues(form);

          await expect(getSubmissionStatus(form)).toBeVisible();

          await expect(getSubmissionStatus(form)).not.toBeEmpty();

          await attemptImplicitSubmission(form);

          expect(submissions).toHaveLength(1);
        });
      }

      test("prevents submission after CAPTCHA token expiration", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await fillValidFields(form);

        await completeCaptchaVerification(form, route, captcha);

        await captcha.expire.click();

        const captchaGroup = form.getByRole("group");

        const captchaStatus = captchaGroup.getByRole("status");

        await expect(captchaStatus).toBeVisible();

        await expect(captchaStatus).not.toBeEmpty();

        await expectVerificationRequired(form);

        await attemptImplicitSubmission(form);

        expect(submissions).toHaveLength(0);

        await expectPreservedValues(form);

        await verifyCaptcha(form, captcha);

        await getSubmitButton(form).click();

        await expect.poll(() => submissions.length).toBe(1);

        await expectEmptyValues(form);

        await expectVerificationRequired(form);
      });

      test("requires fresh CAPTCHA verification after successful submission", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page);

        const form = await navigateToContactForm(page, route);

        await fillValidFields(form);

        await completeCaptchaVerification(form, route, captcha);

        await getSubmitButton(form).click();

        await expect.poll(() => submissions.length).toBe(1);

        await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

        await expectVerificationRequired(form);

        await expectEmptyValues(form);

        await fillValidFields(form);

        await attemptImplicitSubmission(form);

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(submissions).toHaveLength(1);

        await verifyCaptcha(form, captcha);

        await getSubmitButton(form).click();

        await expect.poll(() => submissions.length).toBe(2);

        await expect(captcha.widget).toHaveAttribute("data-reset-count", "2");

        await expectEmptyValues(form);

        await expectVerificationRequired(form);

        expect(captcha.scriptRequests).toHaveLength(1);
      });

      test("allows retry after failure and fresh CAPTCHA verification", async ({
        page,
      }) => {
        const captcha = await mockHCaptcha(page);

        const submissions = await mockWeb3Forms(page, [
          {
            status: 500,

            body: {
              success: false,
            },
          },
          {
            status: 200,

            body: {
              success: true,
            },
          },
        ]);

        const form = await navigateToContactForm(page, route);

        await fillValidFields(form);

        await completeCaptchaVerification(form, route, captcha);

        await getSubmitButton(form).click();

        await expect.poll(() => submissions.length).toBe(1);

        await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

        await expectVerificationRequired(form);

        await expectPreservedValues(form);

        await attemptImplicitSubmission(form);

        await expect(getSubmitButton(form)).toBeDisabled();

        expect(submissions).toHaveLength(1);

        await verifyCaptcha(form, captcha);

        await getSubmitButton(form).click();

        await expect.poll(() => submissions.length).toBe(2);

        await expect(captcha.widget).toHaveAttribute("data-reset-count", "2");

        await expectEmptyValues(form);

        await expectVerificationRequired(form);

        expect(captcha.scriptRequests).toHaveLength(1);
      });
    });
  }
});
