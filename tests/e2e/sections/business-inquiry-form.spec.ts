import { expect, test, type Locator, type Page } from "@playwright/test";

import en from "@/dictionaries/en.json";
import srCyrl from "@/dictionaries/sr-Cyrl.json";
import srLatn from "@/dictionaries/sr-Latn.json";

import type { BusinessInquiryType } from "@/lib/business-inquiry/types";
import { loadContentRegistry } from "@/lib/content/content-loader";

import { HCAPTCHA_TEST_TOKEN, mockHCaptcha } from "../../shared/mocks/hcaptcha";

import { getSectionTestRoutes } from "../../shared/routes";

const entries = loadContentRegistry();

const routes = getSectionTestRoutes("business-inquiry-form").map((route) => {
  const entry = entries.find(
    (candidate) =>
      candidate.kind === route.kind &&
      candidate.data.id === route.id &&
      candidate.locale === route.locale,
  );

  if (!entry) {
    throw new Error(`Missing content for ${route.pathname}.`);
  }

  const sections = entry.data.content.sections.filter(
    (section) => section.type === "business-inquiry-form",
  );
  const section = sections[0];

  if (sections.length !== 1 || section?.type !== "business-inquiry-form") {
    throw new Error(`Expected one business inquiry form on ${route.pathname}.`);
  }

  const { partnershipType, anchorId } = section.content;

  const hasHeroCta = entry.data.content.sections.some(
    (candidate) =>
      candidate.type === "editorial-hero" &&
      candidate.content.cta?.targetId === anchorId,
  );

  return {
    ...route,
    partnershipType,
    anchorId,
    hasHeroCta,
  };
});

const WEB3FORMS_URL = "https://api.web3forms.com/submit";

const CAPTCHA_ACTIVATION_LABELS = {
  "sr-Cyrl": "Покрените сигурносну проверу",
  "sr-Latn": "Pokrenite sigurnosnu proveru",
  en: "Start security verification",
} as const;

const PRIVACY_POLICY_LABELS = {
  "sr-Cyrl": "Политика приватности",
  "sr-Latn": "Politika privatnosti",
  en: "Privacy Policy",
} as const;

const PRIVACY_POLICY_PATHS = {
  "sr-Cyrl": "/politika-privatnosti",
  "sr-Latn": "/sr-Latn/politika-privatnosti",
  en: "/en/privacy-policy",
} as const;

const VALID_VALUES = {
  company: "Example Company",
  name: "Marko Petrovic",
  email: "marko@example.com",
  phone: "+381 60 123 4567",
  city: "Novi Sad",
  message: "We are interested in business cooperation.",
} as const;

const REQUIRED_FIELDS = [
  "company",
  "name",
  "email",
  "city",
  "message",
] as const;

const TEXT_FIELDS = [
  "company",
  "name",
  "email",
  "phone",
  "city",
  "message",
] as const;

const PARTNERSHIP_LABELS = {
  "sr-Cyrl": srCyrl.BusinessInquiryForm.partnershipTypes,
  "sr-Latn": srLatn.BusinessInquiryForm.partnershipTypes,
  en: en.BusinessInquiryForm.partnershipTypes,
} satisfies Record<string, Record<BusinessInquiryType, string>>;

// The transport uses canonical English labels, independent of the UI locale.
const PARTNERSHIP_SUBJECTS = {
  horeca: "HoReCa",
  "private-label": "Private Label",
  "corporate-water": "Corporate Water",
  distribution: "Distribution and Wholesale",
} as const satisfies Record<BusinessInquiryType, string>;

const SUCCESS_MESSAGES = {
  "sr-Cyrl":
    "Ваш пословни упит је успешно послат. Хвала на интересовању за сарадњу.",
  "sr-Latn":
    "Vaš poslovni upit je uspešno poslat. Hvala na interesovanju za saradnju.",
  en: "Your business inquiry has been sent successfully. Thank you for your interest in working with us.",
} as const;

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

type TextField = (typeof TEXT_FIELDS)[number];

type BusinessInquiryRoute = (typeof routes)[number];

type MockResponse = {
  status?: number;
  body?: Record<string, unknown>;
  networkError?: boolean;
  waitFor?: Promise<void>;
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

async function navigateToBusinessInquiryForm(
  page: Page,
  route: BusinessInquiryRoute,
  waitForHydration = true,
): Promise<Locator> {
  const response = await page.goto(route.pathname);

  expect(response?.status()).toBe(route.expectedStatus);

  const section = page.locator("[data-business-inquiry-form]");

  await expect(section).toHaveCount(1);

  const form = section.getByRole("form");

  await expect(form).toHaveCount(1);
  await expect(form).toBeVisible();

  if (waitForHydration) {
    await expect(getCaptchaActivationButton(form, route)).toBeEnabled();

    await expect(getSubmitButton(form)).toBeDisabled();
  }

  return form;
}

function getField(form: Locator, field: TextField): Locator {
  return form.locator(`[name="${field}"]:is(input, textarea)`);
}

function getPartnershipSelect(form: Locator): Locator {
  return form.getByRole("combobox");
}

function getFixedPartnership(form: Locator): Locator {
  return form.locator('input[id$="-partnershipType"]');
}

function getPartnershipControl(
  form: Locator,
  route: BusinessInquiryRoute,
): Locator {
  return route.partnershipType
    ? getFixedPartnership(form)
    : getPartnershipSelect(form);
}

function getExpectedPartnershipLabel(route: BusinessInquiryRoute): string {
  return PARTNERSHIP_LABELS[route.locale][route.partnershipType ?? "horeca"];
}

function getExpectedPartnershipSubject(route: BusinessInquiryRoute): string {
  return PARTNERSHIP_SUBJECTS[route.partnershipType ?? "horeca"];
}

async function expectFixedPartnership(
  form: Locator,
  route: BusinessInquiryRoute,
) {
  const field = getFixedPartnership(form);

  await expect(getPartnershipSelect(form)).toHaveCount(0);
  await expect(field).toHaveCount(1);
  await expect(field).toBeVisible();
  await expect(field).toHaveAccessibleName(/\S+/);
  await expect(field).toHaveAttribute("readonly", "");
  await expect(field).toHaveValue(getExpectedPartnershipLabel(route));
}

function getSubmitButton(form: Locator): Locator {
  return form.locator('button[type="submit"]');
}

function getCaptchaActivationButton(
  form: Locator,
  route: BusinessInquiryRoute,
): Locator {
  return form.getByRole("button", {
    name: CAPTCHA_ACTIVATION_LABELS[route.locale],
    exact: true,
  });
}

async function activateCaptcha(
  form: Locator,
  page: Page,
  route: BusinessInquiryRoute,
) {
  const activationButton = getCaptchaActivationButton(form, route);

  await expect(activationButton).toBeVisible();
  await expect(activationButton).toBeEnabled();

  await activationButton.click();

  await expect(page.getByTestId("mock-hcaptcha")).toBeVisible();

  await expect(activationButton).toHaveCount(0);
  await expect(getSubmitButton(form)).toBeDisabled();
}

async function verifyCaptcha(
  form: Locator,
  page: Page,
  route: BusinessInquiryRoute,
) {
  const activationButton = getCaptchaActivationButton(form, route);

  if (await activationButton.count()) {
    await activateCaptcha(form, page, route);
  }

  const verifyButton = page.getByTestId("captcha-verify");

  await expect(verifyButton).toBeVisible();
  await expect(verifyButton).toBeEnabled();

  await verifyButton.click();

  await expect(getSubmitButton(form)).toBeEnabled();
}

async function attemptImplicitSubmission(form: Locator) {
  await form.evaluate((element) => {
    (element as HTMLFormElement).requestSubmit();
  });
}

function getSubmissionStatus(form: Locator): Locator {
  return form.locator(':scope > p[role="status"]');
}

async function fillValidFields(
  form: Locator,
  page: Page,
  route: BusinessInquiryRoute,
) {
  for (const field of TEXT_FIELDS) {
    await getField(form, field).fill(VALID_VALUES[field]);
  }

  if (route.partnershipType) {
    await expectFixedPartnership(form, route);
    return;
  }

  await getPartnershipSelect(form).click();

  await page
    .getByRole("option", {
      name: getExpectedPartnershipLabel(route),
      exact: true,
    })
    .click();
}

async function expectFieldError(field: Locator, form: Locator) {
  await expect(field).toHaveAttribute("aria-invalid", "true");

  const id = await field.getAttribute("id");

  expect(id).toBeTruthy();

  const errorId = `${id}-error`;

  const describedBy = await field.getAttribute("aria-describedby");

  expect(describedBy?.split(/\s+/)).toContain(errorId);

  const error = form.locator(`[id="${errorId}"]`);

  await expect(error).toBeVisible();
  await expect(error).not.toBeEmpty();
}

async function expectPreservedValues(
  form: Locator,
  route: BusinessInquiryRoute,
) {
  for (const field of TEXT_FIELDS) {
    await expect(getField(form, field)).toHaveValue(VALID_VALUES[field]);
  }

  if (route.partnershipType) {
    await expectFixedPartnership(form, route);
  } else {
    await expect(getPartnershipSelect(form)).toContainText(
      getExpectedPartnershipLabel(route),
    );
  }
}

async function expectEmptyValues(form: Locator, route: BusinessInquiryRoute) {
  for (const field of TEXT_FIELDS) {
    await expect(getField(form, field)).toHaveValue("");
  }

  if (route.partnershipType) {
    await expectFixedPartnership(form, route);
  } else {
    await expect(getPartnershipSelect(form)).toHaveAttribute(
      "data-placeholder",
      "",
    );
  }
}

async function expectEnabledControls(
  form: Locator,
  route: BusinessInquiryRoute,
) {
  for (const field of TEXT_FIELDS) {
    await expect(getField(form, field)).toBeEnabled();
  }

  await expect(getPartnershipControl(form, route)).toBeEnabled();

  await expect(getSubmitButton(form)).toBeDisabled();
}

async function expectDisabledControls(
  form: Locator,
  route: BusinessInquiryRoute,
) {
  for (const field of TEXT_FIELDS) {
    await expect(getField(form, field)).toBeDisabled();
  }

  await expect(getPartnershipControl(form, route)).toBeDisabled();

  await expect(getSubmitButton(form)).toBeDisabled();
}

test.describe("Business inquiry form @business-inquiry", () => {
  test.describe("Rendering and validation", () => {
    for (const route of routes) {
      test.describe(route.pathname, () => {
        test.beforeEach(async ({ page }) => {
          await mockHCaptcha(page);

          // Prevent real email submissions.
          await page.route(WEB3FORMS_URL, (requestRoute) =>
            requestRoute.abort(),
          );
        });

        test("renders an accessible business inquiry form", async ({
          page,
        }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await expect(form).toHaveAccessibleName(/\S+/);

          for (const fieldName of TEXT_FIELDS) {
            const field = getField(form, fieldName);

            await expect(field).toHaveCount(1);
            await expect(field).toBeVisible();
            await expect(field).toHaveAccessibleName(/\S+/);
          }

          for (const fieldName of REQUIRED_FIELDS) {
            await expect(getField(form, fieldName)).toHaveAttribute(
              "required",
              "",
            );
          }

          await expect(getField(form, "phone")).not.toHaveAttribute(
            "required",
            "",
          );

          if (route.partnershipType) {
            await expectFixedPartnership(form, route);
          } else {
            const select = getPartnershipSelect(form);

            await expect(getFixedPartnership(form)).toHaveCount(0);
            await expect(select).toHaveCount(1);
            await expect(select).toHaveAccessibleName(/\S+/);
            await expect(select).toHaveAttribute("aria-required", "true");
          }

          await expect(getCaptchaActivationButton(form, route)).toBeVisible();

          await expect(getSubmitButton(form)).toBeVisible();
          await expect(getSubmitButton(form)).toBeDisabled();
        });

        test("enables controls after hydration", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await expectEnabledControls(form, route);
        });

        test("renders a localized privacy policy link", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          const privacyLink = form.getByRole("link", {
            name: PRIVACY_POLICY_LABELS[route.locale],
            exact: true,
          });

          await expect(privacyLink).toHaveCount(1);
          await expect(privacyLink).toBeVisible();

          const href = await privacyLink.getAttribute("href");

          expect(href).toBeTruthy();

          const url = new URL(href!, page.url());

          expect(url.pathname.replace(/\/+$/, "")).toBe(
            PRIVACY_POLICY_PATHS[route.locale],
          );

          const response = await page.request.get(url.href);

          expect(response.status()).toBe(200);
        });

        test("uses POST as the native form method", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await expect(form).toHaveAttribute("method", "post");
        });

        test("rejects empty required fields", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          for (const field of REQUIRED_FIELDS) {
            await expectFieldError(getField(form, field), form);
          }

          if (route.partnershipType) {
            await expectFixedPartnership(form, route);
            const id = await getFixedPartnership(form).getAttribute("id");
            expect(id).toBeTruthy();
            await expect(form.locator(`[id="${id}-error"]`)).toHaveCount(0);
          } else {
            await expectFieldError(getPartnershipSelect(form), form);
          }

          await expect(getField(form, "phone")).toHaveAttribute(
            "aria-invalid",
            "false",
          );
        });

        test("focuses the first invalid field", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect(getField(form, "company")).toBeFocused();
        });

        test("rejects an invalid email address", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          const email = getField(form, "email");

          await email.fill("invalid-email");

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expectFieldError(email, form);
          await expect(email).toBeFocused();
        });

        test("rejects an invalid phone number", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          const phone = getField(form, "phone");

          await phone.fill("invalid-phone");

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expectFieldError(phone, form);
          await expect(phone).toBeFocused();
        });

        test("accepts an empty optional phone number", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          const phone = getField(form, "phone");

          await phone.clear();

          await verifyCaptcha(form, page, route);

          const submissionRequest = page.waitForRequest(
            (request) =>
              request.url() === WEB3FORMS_URL && request.method() === "POST",
          );

          await getSubmitButton(form).click();

          await submissionRequest;

          await expect(phone).toHaveAttribute("aria-invalid", "false");
        });

        test("clears field errors when a value is edited", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          const company = getField(form, "company");

          await expectFieldError(company, form);

          await company.fill(VALID_VALUES.company);

          await expect(company).toHaveAttribute("aria-invalid", "false");

          await expect(company).not.toHaveAttribute(
            "aria-describedby",
            /-error/,
          );
        });

        if (route.partnershipType) {
          test("keeps the configured partnership read-only on keyboard input", async ({
            page,
          }) => {
            const form = await navigateToBusinessInquiryForm(page, route);
            const field = getFixedPartnership(form);

            await expectFixedPartnership(form, route);
            await field.focus();
            await expect(field).toBeFocused();
            await field.press("Home");
            await field.press("Delete");
            await field.press("A");
            await expectFixedPartnership(form, route);
            await expect(page.getByRole("listbox")).toHaveCount(0);
          });
        } else {
          test("supports keyboard partnership selection", async ({ page }) => {
            const form = await navigateToBusinessInquiryForm(page, route);

            const select = getPartnershipSelect(form);

            await select.focus();

            await expect(select).toBeFocused();

            await select.press("Enter");

            const listbox = page.getByRole("listbox");

            await expect(listbox).toBeVisible();

            await expect(listbox.getByRole("option")).toHaveCount(4);

            await page.keyboard.press("Home");

            await page.keyboard.press("Enter");

            await expect(listbox).toHaveCount(0);

            await expect(select).toContainText(
              getExpectedPartnershipLabel(route),
            );

            await expect(select).toBeFocused();
          });
        }

        test("updates the message character counter", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          const message = getField(form, "message");

          const id = await message.getAttribute("id");

          expect(id).toBeTruthy();

          const counter = form.locator(`[id="${id}-count"]`);

          await expect(counter).toHaveText("0 / 2000");

          await message.fill(VALID_VALUES.message);

          await expect(counter).toHaveText(
            `${VALID_VALUES.message.length} / 2000`,
          );

          await message.clear();

          await expect(counter).toHaveText("0 / 2000");
        });

        test("enforces the maximum message length", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route);

          const message = getField(form, "message");

          await expect(message).toHaveAttribute("maxlength", "2000");

          await message.fill("a".repeat(2001));

          await expect(message).toHaveValue("a".repeat(2000));
        });

        test("matches the configured business inquiry anchor and hero CTA", async ({
          page,
        }) => {
          await navigateToBusinessInquiryForm(page, route);

          const section = page.locator("[data-business-inquiry-form]");

          await expect(section).toHaveAttribute("id", route.anchorId);
          await expect(page.locator(`[id="${route.anchorId}"]`)).toHaveCount(1);

          const cta = page
            .locator("[data-editorial-hero], [data-text-hero]")
            .locator(`a[href="#${route.anchorId}"]`);

          if (!route.hasHeroCta) {
            await expect(cta).toHaveCount(0);
            return;
          }

          await expect(cta).toHaveCount(1);
          await cta.click();

          await expect(page).toHaveURL(new RegExp(`#${route.anchorId}$`));
          await expect(
            section.getByRole("heading", { level: 2 }),
          ).toBeInViewport();
        });
      });
    }
  });

  test.describe("CAPTCHA and submission", () => {
    for (const route of routes) {
      test.describe(route.pathname, () => {
        test("does not load CAPTCHA before interaction", async ({ page }) => {
          const captcha = await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page);

          await navigateToBusinessInquiryForm(page, route);

          await page.waitForLoadState("load");

          expect(captcha.scriptRequests).toHaveLength(0);

          await expect(captcha.widget).toHaveCount(0);

          expect(submissions).toHaveLength(0);
        });

        test("loads CAPTCHA only after explicit activation", async ({
          page,
        }) => {
          const captcha = await mockHCaptcha(page);

          await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await getField(form, "company").focus();

          await fillValidFields(form, page, route);

          await expect(captcha.widget).toHaveCount(0);

          expect(captcha.scriptRequests).toHaveLength(0);

          await expect(getSubmitButton(form)).toBeDisabled();

          await activateCaptcha(form, page, route);

          await expect(captcha.widget).toBeVisible();

          await expect(captcha.verify).toBeVisible();

          expect(captcha.scriptRequests).toHaveLength(1);
        });

        test("does not submit invalid content", async ({ page }) => {
          await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expectFieldError(getField(form, "company"), form);

          expect(submissions).toHaveLength(0);
        });

        test("does not submit without CAPTCHA verification", async ({
          page,
        }) => {
          await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          await expect(getSubmitButton(form)).toBeDisabled();

          await attemptImplicitSubmission(form);

          await expect(page.getByTestId("mock-hcaptcha")).toHaveCount(0);

          expect(submissions).toHaveLength(0);

          await activateCaptcha(form, page, route);

          await expect(getSubmitButton(form)).toBeDisabled();

          await attemptImplicitSubmission(form);

          await expect(getSubmitButton(form)).toBeDisabled();

          await expectPreservedValues(form, route);

          expect(submissions).toHaveLength(0);
        });

        test("submits the expected business inquiry payload", async ({
          page,
        }) => {
          const captcha = await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(1);

          expect(submissions[0]).toStrictEqual({
            access_key: expect.stringMatching(
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
            ),

            name: VALID_VALUES.name,

            email: VALID_VALUES.email,

            subject: `[Business Inquiry] ${getExpectedPartnershipSubject(route)}`,

            message: [
              `Company: ${VALID_VALUES.company}`,
              `Contact person: ${VALID_VALUES.name}`,
              `Email: ${VALID_VALUES.email}`,
              `Phone: ${VALID_VALUES.phone}`,
              `City: ${VALID_VALUES.city}`,
              `Partnership type: ${getExpectedPartnershipSubject(route)}`,
              "",
              "Message:",
              VALID_VALUES.message,
            ].join("\n"),

            "h-captcha-response": HCAPTCHA_TEST_TOKEN,
          });

          await expectEmptyValues(form, route);

          await expect(getSubmissionStatus(form)).toHaveText(
            SUCCESS_MESSAGES[route.locale],
          );

          await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

          await expectEnabledControls(form, route);

          await fillValidFields(form, page, route);

          await attemptImplicitSubmission(form);

          await expect(getSubmitButton(form)).toBeDisabled();

          expect(submissions).toHaveLength(1);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(2);

          await expect(captcha.widget).toHaveAttribute("data-reset-count", "2");

          await expectEmptyValues(form, route);

          await expectEnabledControls(form, route);

          expect(captcha.scriptRequests).toHaveLength(1);
        });

        test("submits successfully without an optional phone", async ({
          page,
        }) => {
          await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          await getField(form, "phone").clear();

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(1);

          expect(submissions[0]).toEqual(
            expect.objectContaining({
              message: expect.stringContaining("Phone: -\n"),
            }),
          );

          await expect(getSubmissionStatus(form)).toHaveText(
            SUCCESS_MESSAGES[route.locale],
          );

          await expectEmptyValues(form, route);
        });

        test("prevents duplicate submissions", async ({ page }) => {
          await mockHCaptcha(page);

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
            const form = await navigateToBusinessInquiryForm(page, route);

            await fillValidFields(form, page, route);

            await verifyCaptcha(form, page, route);

            const submit = getSubmitButton(form);

            await submit.click();

            await expect.poll(() => submissions.length).toBe(1);

            await expectDisabledControls(form, route);

            await expect(form).toHaveAttribute("aria-busy", "true");

            await expect(submit).toHaveAttribute("aria-busy", "true");

            await form.evaluate((element) => {
              const nativeForm = element as HTMLFormElement;

              nativeForm.requestSubmit();
              nativeForm.requestSubmit();
            });

            expect(submissions).toHaveLength(1);

            releaseRequest();

            await expectEnabledControls(form, route);
            await expectEmptyValues(form, route);

            await expect(form).toHaveAttribute("aria-busy", "false");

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

            const form = await navigateToBusinessInquiryForm(page, route);

            await fillValidFields(form, page, route);

            await verifyCaptcha(form, page, route);

            await getSubmitButton(form).click();

            await expect.poll(() => submissions.length).toBe(1);

            await expect(captcha.widget).toHaveAttribute(
              "data-reset-count",
              "1",
            );

            await expectEnabledControls(form, route);

            await expectPreservedValues(form, route);

            const status = getSubmissionStatus(form);

            await expect(status).toBeVisible();

            await expect(status).not.toBeEmpty();

            await expect(status).not.toHaveText(SUCCESS_MESSAGES[route.locale]);

            await expect(form).toHaveAttribute("aria-busy", "false");

            expect(submissions).toHaveLength(1);
          });
        }

        test("allows retry after a failed submission", async ({ page }) => {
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

          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(1);

          await expectEnabledControls(form, route);

          await expectPreservedValues(form, route);

          await expect(captcha.widget).toHaveAttribute("data-reset-count", "1");

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(2);

          await expect(getSubmissionStatus(form)).toHaveText(
            SUCCESS_MESSAGES[route.locale],
          );

          await expectEmptyValues(form, route);

          await expect(captcha.widget).toHaveAttribute("data-reset-count", "2");

          await expectEnabledControls(form, route);

          expect(captcha.scriptRequests).toHaveLength(1);
        });

        test("prevents submission after CAPTCHA expiration", async ({
          page,
        }) => {
          const captcha = await mockHCaptcha(page);

          const submissions = await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await fillValidFields(form, page, route);

          await verifyCaptcha(form, page, route);

          await captcha.expire.click();

          await expect(getSubmitButton(form)).toBeDisabled();

          const captchaGroup = form.getByRole("group");

          const captchaStatus = captchaGroup.getByRole("status");

          await expect(captchaStatus).toBeVisible();
          await expect(captchaStatus).not.toBeEmpty();

          await attemptImplicitSubmission(form);

          await expect(getSubmitButton(form)).toBeDisabled();

          await expectPreservedValues(form, route);

          expect(submissions).toHaveLength(0);

          await verifyCaptcha(form, page, route);

          await getSubmitButton(form).click();

          await expect.poll(() => submissions.length).toBe(1);

          await expectEmptyValues(form, route);

          await expectEnabledControls(form, route);
        });
      });
    }
  });

  test.describe("Responsive layout", () => {
    const viewports = [
      {
        name: "small mobile",
        width: 320,
        height: 720,
      },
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

    for (const route of routes) {
      for (const viewport of viewports) {
        test(`${route.pathname} fits the ${viewport.name} viewport`, async ({
          page,
        }) => {
          await page.setViewportSize({
            width: viewport.width,
            height: viewport.height,
          });

          await mockHCaptcha(page);

          await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route);

          await form.scrollIntoViewIfNeeded();

          const hasOverflow = await form.evaluate((element) => {
            return element.scrollWidth > element.clientWidth + 1;
          });

          expect(hasOverflow).toBe(false);

          for (const field of TEXT_FIELDS) {
            await expect(getField(form, field)).toBeVisible();
          }

          if (route.partnershipType) {
            await expectFixedPartnership(form, route);
            const field = getFixedPartnership(form);
            const bounds = await field.boundingBox();

            expect(bounds).not.toBeNull();
            if (!bounds) {
              throw new Error("Missing fixed partnership field bounds.");
            }
            expect(bounds.x).toBeGreaterThanOrEqual(-1);
            expect(bounds.x + bounds.width).toBeLessThanOrEqual(
              viewport.width + 1,
            );
          } else {
            const select = getPartnershipSelect(form);

            await select.click();

            const listbox = page.getByRole("listbox");

            await expect(listbox).toBeVisible();

            const bounds = await listbox.boundingBox();

            expect(bounds).not.toBeNull();

            if (!bounds) {
              throw new Error("Missing partnership select bounds.");
            }

            expect(bounds.x).toBeGreaterThanOrEqual(-1);

            expect(bounds.x + bounds.width).toBeLessThanOrEqual(
              viewport.width + 1,
            );

            await page.keyboard.press("Escape");

            await expect(listbox).toHaveCount(0);
          }

          await expect(getCaptchaActivationButton(form, route)).toBeVisible();

          await expect(getSubmitButton(form)).toBeVisible();
          await expect(getSubmitButton(form)).toBeDisabled();
        });
      }
    }
  });

  test.describe("Without JavaScript", () => {
    test.use({
      javaScriptEnabled: false,
    });

    for (const route of routes) {
      test.describe(route.pathname, () => {
        test("preserves server-rendered markup", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route, false);

          for (const field of TEXT_FIELDS) {
            await expect(getField(form, field)).toBeVisible();
          }

          if (route.partnershipType) {
            await expectFixedPartnership(form, route);
          } else {
            await expect(getPartnershipSelect(form)).toBeVisible();
          }

          await expect(getSubmitButton(form)).toBeVisible();
        });

        test("disables all submission controls", async ({ page }) => {
          const submissions = await mockWeb3Forms(page);

          const form = await navigateToBusinessInquiryForm(page, route, false);

          await expectDisabledControls(form, route);

          await expect(getCaptchaActivationButton(form, route)).toBeDisabled();

          await expect(form).toHaveAttribute("method", "post");

          expect(submissions).toHaveLength(0);
        });

        test("displays a localized unavailable message", async ({ page }) => {
          const form = await navigateToBusinessInquiryForm(page, route, false);

          const fallback = form.locator("noscript p");

          await expect(fallback).toHaveCount(1);
          await expect(fallback).toBeVisible();
          await expect(fallback).not.toBeEmpty();
        });
      });
    }
  });
});
