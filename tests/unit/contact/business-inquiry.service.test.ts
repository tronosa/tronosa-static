import { beforeEach, describe, expect, it, vi } from "vitest";

import { submitContactForm } from "@/lib/contact/contact.service";

import { contactSubmissionSchema } from "@/lib/contact/contact.schema";

import { CONTACT_LIMITS } from "@/lib/contact/contact.constants";

import {
  BUSINESS_INQUIRY_LIMITS,
  BUSINESS_INQUIRY_TYPES,
} from "@/lib/business-inquiry/business-inquiry.constants";

import {
  submitBusinessInquiry,
  toContactSubmission,
} from "@/lib/business-inquiry/business-inquiry.service";

import type { BusinessInquirySubmission } from "@/lib/business-inquiry/types";

vi.mock("@/lib/contact/contact.service", () => ({
  submitContactForm: vi.fn(),
}));

const mockedSubmitContactForm = vi.mocked(submitContactForm);

const validSubmission = {
  company: "Example Company",
  name: "Example Person",
  email: "contact@example.com",
  phone: "+381 60 000 0000",
  city: "Novi Sad",
  partnershipType: "horeca",
  message: "We are interested in business cooperation.",
} satisfies BusinessInquirySubmission;

describe("Business inquiry transport adapter", () => {
  it("preserves contact information", () => {
    const result = toContactSubmission(validSubmission);

    expect(result.name).toBe(validSubmission.name);
    expect(result.email).toBe(validSubmission.email);
  });

  it("generates a business inquiry subject", () => {
    const result = toContactSubmission(validSubmission);

    expect(result.subject).toBe("[Business Inquiry] HoReCa");
  });

  it("includes all submitted information in the message", () => {
    const result = toContactSubmission(validSubmission);

    expect(result.message).toContain(`Company: ${validSubmission.company}`);

    expect(result.message).toContain(`Contact person: ${validSubmission.name}`);

    expect(result.message).toContain(`Email: ${validSubmission.email}`);

    expect(result.message).toContain(`Phone: ${validSubmission.phone}`);

    expect(result.message).toContain(`City: ${validSubmission.city}`);

    expect(result.message).toContain("Partnership type: HoReCa");

    expect(result.message).toContain(validSubmission.message);
  });

  it("represents an omitted phone safely", () => {
    const result = toContactSubmission({
      ...validSubmission,
      phone: "",
    });

    expect(result.message).toContain("Phone: -");
  });

  it.each(BUSINESS_INQUIRY_TYPES)(
    "produces a valid contact submission for %s",
    (partnershipType) => {
      const result = toContactSubmission({
        ...validSubmission,
        partnershipType,
      });

      expect(contactSubmissionSchema.safeParse(result).success).toBe(true);
    },
  );

  it("supports the maximum business inquiry message length", () => {
    const result = toContactSubmission({
      ...validSubmission,
      message: "a".repeat(BUSINESS_INQUIRY_LIMITS.message.max),
    });

    expect(result.message.length).toBeLessThanOrEqual(
      CONTACT_LIMITS.message.max,
    );

    expect(contactSubmissionSchema.safeParse(result).success).toBe(true);
  });

  it("supports maximum values for all business fields", () => {
    const result = toContactSubmission({
      company: "a".repeat(BUSINESS_INQUIRY_LIMITS.company.max),

      name: "a".repeat(CONTACT_LIMITS.name.max),

      email: `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.com`,

      phone: "1".repeat(BUSINESS_INQUIRY_LIMITS.phone.max),

      city: "a".repeat(BUSINESS_INQUIRY_LIMITS.city.max),

      partnershipType: "distribution",

      message: "a".repeat(BUSINESS_INQUIRY_LIMITS.message.max),
    });

    expect(result.message.length).toBeLessThanOrEqual(
      CONTACT_LIMITS.message.max,
    );

    expect(contactSubmissionSchema.safeParse(result).success).toBe(true);
  });
});

describe("Business inquiry submission service", () => {
  beforeEach(() => {
    mockedSubmitContactForm.mockReset();

    mockedSubmitContactForm.mockResolvedValue({
      success: true,
    });
  });

  it("delegates valid inquiries to the contact service", async () => {
    const result = await submitBusinessInquiry(validSubmission, {
      captchaToken: "captcha-token",
    });

    expect(result).toEqual({
      success: true,
    });

    expect(mockedSubmitContactForm).toHaveBeenCalledTimes(1);

    expect(mockedSubmitContactForm).toHaveBeenCalledWith(
      toContactSubmission(validSubmission),
      {
        captchaToken: "captcha-token",
      },
    );
  });

  it("rejects invalid input before calling the transport", async () => {
    const result = await submitBusinessInquiry({
      ...validSubmission,
      company: "",
    });

    expect(result).toEqual({
      success: false,
      code: "invalid-input",
    });

    expect(mockedSubmitContactForm).not.toHaveBeenCalled();
  });

  it("rejects unknown partnership types", async () => {
    const result = await submitBusinessInquiry({
      ...validSubmission,
      partnershipType: "unknown",
    });

    expect(result).toEqual({
      success: false,
      code: "invalid-input",
    });

    expect(mockedSubmitContactForm).not.toHaveBeenCalled();
  });

  it("normalizes submitted values before transport", async () => {
    await submitBusinessInquiry({
      ...validSubmission,
      company: " Example Company ",
      city: " Novi Sad ",
    });

    expect(mockedSubmitContactForm).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("Company: Example Company\n"),
      }),
      expect.any(Object),
    );
  });

  it.each([
    "configuration-error",
    "verification-failed",
    "rate-limited",
    "network-error",
    "service-unavailable",
    "submission-failed",
    "invalid-input",
  ] as const)("preserves transport error code %s", async (code) => {
    mockedSubmitContactForm.mockResolvedValue({
      success: false,
      code,
    });

    const result = await submitBusinessInquiry(validSubmission);

    expect(result).toEqual({
      success: false,
      code,
    });
  });

  it("does not create its own captcha token", async () => {
    await submitBusinessInquiry(validSubmission);

    expect(mockedSubmitContactForm).toHaveBeenCalledWith(expect.any(Object), {
      captchaToken: undefined,
    });
  });

  it("rejects an invalid adapted submission before calling the transport", async () => {
    const validationSpy = vi
      .spyOn(contactSubmissionSchema, "safeParse")
      .mockImplementationOnce(() => contactSubmissionSchema.safeParse({}));

    try {
      const result = await submitBusinessInquiry(validSubmission);

      expect(result).toEqual({
        success: false,
        code: "invalid-input",
      });

      expect(mockedSubmitContactForm).not.toHaveBeenCalled();
    } finally {
      validationSpy.mockRestore();
    }
  });
});
