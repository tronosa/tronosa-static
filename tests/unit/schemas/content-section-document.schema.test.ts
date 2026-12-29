import { describe, expect, it } from "vitest";

import { contentSectionContentSchema } from "@/components/sections/ContentSection/content-section.schema";

const heading = {
  type: "heading",
  level: 2,
  children: [
    {
      text: "Quality Policy",
    },
  ],
};

const paragraph = {
  type: "paragraph",
  children: [
    {
      text: "Quality and safety policy.",
    },
  ],
};

const baseContent = {
  width: "medium",
  blocks: [heading, paragraph],
};

const document = {
  label: "Download document",
  href: "/documents/politika-kvaliteta-i-bezbednosti-2026.docx",
};

describe("Content section documents", () => {
  it("accepts existing content without a document", () => {
    const result = contentSectionContentSchema.safeParse(baseContent);

    expect(result.success).toBe(true);
  });

  it.each(["prose", "cards"])(
    "accepts a document with the %s layout",
    (layout) => {
      const result = contentSectionContentSchema.safeParse({
        ...baseContent,
        layout,
        document,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each([
    "/documents/politika-kvaliteta-i-bezbednosti-2026.docx",
    "/documents/politika-kvaliteta-i-bezbednosti-2026.pdf",
  ])("accepts a supported document path: %s", (href) => {
    const result = contentSectionContentSchema.safeParse({
      ...baseContent,
      document: {
        ...document,
        href,
      },
    });

    expect(result.success).toBe(true);
  });

  it.each([
    "",
    "/documents/document.exe",
    "/documents/document.zip",
    "/documents/../document.pdf",
    "/document.pdf",
    "https://example.com/document.pdf",
    "//example.com/document.pdf",
    "javascript:alert(1)",
    "/documents/document.pdf?download=true",
    "/documents/document.pdf#page=1",
  ])("rejects an invalid document path: %s", (href) => {
    const result = contentSectionContentSchema.safeParse({
      ...baseContent,
      document: {
        ...document,
        href,
      },
    });

    expect(result.success).toBe(false);
  });

  it.each(["", " ", "   "])("rejects an empty document label: %j", (label) => {
    const result = contentSectionContentSchema.safeParse({
      ...baseContent,
      document: {
        ...document,
        label,
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects unexpected document properties", () => {
    const result = contentSectionContentSchema.safeParse({
      ...baseContent,
      document: {
        ...document,
        unexpected: true,
      },
    });

    expect(result.success).toBe(false);
  });

  it("preserves card validation when a document is present", () => {
    const result = contentSectionContentSchema.safeParse({
      ...baseContent,
      layout: "cards",
      blocks: [heading],
      document,
    });

    expect(result.success).toBe(false);
  });
});
