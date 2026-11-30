import { describe, expect, it } from "vitest";

import {
  businessInquiryFormContentSchema,
  businessInquiryFormSectionSchema,
} from "@/components/sections/BusinessInquiryForm/business-inquiry-form.schema";

import { BUSINESS_INQUIRY_TYPES } from "@/lib/business-inquiry/business-inquiry.constants";

const validContent = {
  eyebrow: "Business partnerships",
  title: "Let's get to know each other.",
  description: "Tell us more about your business.",
};

const validImage = {
  alt: "",
  desktop: {
    src: "/partners/production.webp",
    width: 1200,
    height: 1600,
  },
};

describe("Business inquiry form content schema", () => {
  it("accepts valid content", () => {
    expect(
      businessInquiryFormContentSchema.safeParse(validContent).success,
    ).toBe(true);
  });

  it("provides the default anchor ID", () => {
    const result = businessInquiryFormContentSchema.parse(validContent);

    expect(result.anchorId).toBe("business-inquiry");
  });

  it("accepts a custom anchor ID", () => {
    const result = businessInquiryFormContentSchema.parse({
      ...validContent,
      anchorId: "horeca-inquiry",
    });

    expect(result.anchorId).toBe("horeca-inquiry");
  });

  it.each([
    "",
    "BusinessInquiry",
    "#business-inquiry",
    "business inquiry",
    "-business-inquiry",
    "business-inquiry-",
    "1business-inquiry",
  ])("rejects invalid anchor ID %j", (anchorId) => {
    expect(
      businessInquiryFormContentSchema.safeParse({
        ...validContent,
        anchorId,
      }).success,
    ).toBe(false);
  });

  it("accepts content without an eyebrow", () => {
    expect(
      businessInquiryFormContentSchema.safeParse({
        ...validContent,
        eyebrow: undefined,
      }).success,
    ).toBe(true);
  });

  it.each(["eyebrow", "title", "description"] as const)(
    "rejects an empty %s",
    (field) => {
      expect(
        businessInquiryFormContentSchema.safeParse({
          ...validContent,
          [field]: " ",
        }).success,
      ).toBe(false);
    },
  );

  it("accepts optional image content", () => {
    expect(
      businessInquiryFormContentSchema.safeParse({
        ...validContent,
        image: validImage,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid image content", () => {
    expect(
      businessInquiryFormContentSchema.safeParse({
        ...validContent,
        image: {},
      }).success,
    ).toBe(false);
  });

  it.each(BUSINESS_INQUIRY_TYPES)(
    "accepts predefined partnership type %s",
    (partnershipType) => {
      expect(
        businessInquiryFormContentSchema.safeParse({
          ...validContent,
          partnershipType,
        }).success,
      ).toBe(true);
    },
  );

  it("rejects an unsupported partnership type", () => {
    expect(
      businessInquiryFormContentSchema.safeParse({
        ...validContent,
        partnershipType: "unknown",
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported properties", () => {
    expect(
      businessInquiryFormContentSchema.safeParse({
        ...validContent,
        accessKey: "unsupported",
      }).success,
    ).toBe(false);
  });
});

describe("Business inquiry form section schema", () => {
  const validSection = {
    id: "partners-business-inquiry",
    type: "business-inquiry-form",
    content: validContent,
  };

  it("accepts a valid section", () => {
    expect(
      businessInquiryFormSectionSchema.safeParse(validSection).success,
    ).toBe(true);
  });

  it("rejects an invalid section type", () => {
    expect(
      businessInquiryFormSectionSchema.safeParse({
        ...validSection,
        type: "contact-form",
      }).success,
    ).toBe(false);
  });

  it("rejects an empty section ID", () => {
    expect(
      businessInquiryFormSectionSchema.safeParse({
        ...validSection,
        id: "",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid section content", () => {
    expect(
      businessInquiryFormSectionSchema.safeParse({
        ...validSection,
        content: {},
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported section properties", () => {
    expect(
      businessInquiryFormSectionSchema.safeParse({
        ...validSection,
        unsupported: true,
      }).success,
    ).toBe(false);
  });
});
