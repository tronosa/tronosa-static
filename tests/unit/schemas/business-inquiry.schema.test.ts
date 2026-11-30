import { describe, expect, it } from "vitest";

import {
  businessInquirySubmissionSchema,
  businessInquiryTypeSchema,
} from "@/lib/business-inquiry/business-inquiry.schema";

import {
  BUSINESS_INQUIRY_LIMITS,
  BUSINESS_INQUIRY_TYPES,
} from "@/lib/business-inquiry/business-inquiry.constants";

const validSubmission = {
  company: "Example Company",
  name: "Example Person",
  email: "contact@example.com",
  phone: "+381 60 000 0000",
  city: "Novi Sad",
  partnershipType: "horeca",
  message: "We are interested in business cooperation.",
};

describe("Business inquiry type schema", () => {
  it.each(BUSINESS_INQUIRY_TYPES)(
    "accepts partnership type %s",
    (partnershipType) => {
      expect(businessInquiryTypeSchema.safeParse(partnershipType).success).toBe(
        true,
      );
    },
  );

  it.each(["", "other", "unknown", "HORECA", "contact", null, 123])(
    "rejects invalid partnership type %j",
    (value) => {
      expect(businessInquiryTypeSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("Business inquiry submission schema", () => {
  it("accepts a valid business inquiry", () => {
    expect(
      businessInquirySubmissionSchema.safeParse(validSubmission).success,
    ).toBe(true);
  });

  it("trims submitted values", () => {
    const result = businessInquirySubmissionSchema.parse({
      ...validSubmission,

      company: " Example Company ",
      name: " Example Person ",
      email: " contact@example.com ",
      phone: " +381 60 000 0000 ",
      city: " Novi Sad ",
      message: " A valid business inquiry. ",
    });

    expect(result).toEqual({
      company: "Example Company",
      name: "Example Person",
      email: "contact@example.com",
      phone: "+381 60 000 0000",
      city: "Novi Sad",
      partnershipType: "horeca",
      message: "A valid business inquiry.",
    });
  });

  it.each([
    "company",
    "name",
    "email",
    "city",
    "partnershipType",
    "message",
  ] as const)("rejects an empty required field: %s", (field) => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        [field]: "",
      }).success,
    ).toBe(false);
  });

  it("accepts an empty optional phone", () => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        phone: "",
      }).success,
    ).toBe(true);
  });

  it("defaults an undefined phone to an empty string", () => {
    const result = businessInquirySubmissionSchema.parse({
      ...validSubmission,
      phone: undefined,
    });

    expect(result.phone).toBe("");
  });

  it.each([
    "+381 60 123 4567",
    "0601234567",
    "+44 20 1234 5678",
    "+1 (202) 555-0123",
    "021-123-456",
    "123456",
  ])("accepts phone format %s", (phone) => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        phone,
      }).success,
    ).toBe(true);
  });

  it.each([
    "123",
    "abc",
    "060-call-me",
    "+",
    "---",
    "++381601234567",
    "+381\n60",
    "+381<script>",
  ])("rejects invalid phone format %j", (phone) => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        phone,
      }).success,
    ).toBe(false);
  });

  it("rejects an excessively long phone", () => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        phone: "1".repeat(BUSINESS_INQUIRY_LIMITS.phone.max + 1),
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid email", () => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        email: "invalid-email",
      }).success,
    ).toBe(false);
  });

  it.each(["company", "name", "city"] as const)(
    "rejects multiline values for %s",
    (field) => {
      expect(
        businessInquirySubmissionSchema.safeParse({
          ...validSubmission,
          [field]: "First line\nSecond line",
        }).success,
      ).toBe(false);
    },
  );

  it("accepts a multiline message", () => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        message: "First line of the inquiry.\nSecond line.",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["company", BUSINESS_INQUIRY_LIMITS.company.max],
    ["city", BUSINESS_INQUIRY_LIMITS.city.max],
    ["message", BUSINESS_INQUIRY_LIMITS.message.max],
  ] as const)("rejects values exceeding the %s limit", (field, limit) => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        [field]: "a".repeat(limit + 1),
      }).success,
    ).toBe(false);
  });

  it.each([
    ["company", BUSINESS_INQUIRY_LIMITS.company.min],
    ["city", BUSINESS_INQUIRY_LIMITS.city.min],
    ["message", BUSINESS_INQUIRY_LIMITS.message.min],
  ] as const)("rejects values below the %s minimum", (field, limit) => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        [field]: "a".repeat(limit - 1),
      }).success,
    ).toBe(false);
  });

  it("accepts maximum supported message length", () => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        message: "a".repeat(BUSINESS_INQUIRY_LIMITS.message.max),
      }).success,
    ).toBe(true);
  });

  it("rejects unsupported properties", () => {
    expect(
      businessInquirySubmissionSchema.safeParse({
        ...validSubmission,
        access_key: "untrusted-key",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid input types", () => {
    expect(businessInquirySubmissionSchema.safeParse(null).success).toBe(false);

    expect(businessInquirySubmissionSchema.safeParse([]).success).toBe(false);

    expect(businessInquirySubmissionSchema.safeParse("invalid").success).toBe(
      false,
    );
  });
});
