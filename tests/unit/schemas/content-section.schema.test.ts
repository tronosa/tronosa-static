import { describe, expect, it } from "vitest";

import { contentSectionContentSchema } from "@/components/sections/ContentSection/content-section.schema";

const heading = {
  type: "heading",
  level: 2,
  children: [{ text: "Example heading" }],
};

const paragraph = {
  type: "paragraph",
  children: [{ text: "Example paragraph." }],
};

describe("Content section layout", () => {
  it("accepts existing content without a layout", () => {
    const result = contentSectionContentSchema.safeParse({
      blocks: [paragraph],
    });

    expect(result.success).toBe(true);
  });

  it("preserves the default content width", () => {
    const result = contentSectionContentSchema.parse({
      blocks: [paragraph],
    });

    expect(result.width).toBe("narrow");
  });

  it("accepts an explicit prose layout", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "prose",
      blocks: [paragraph, heading, paragraph],
    });

    expect(result.success).toBe(true);
  });

  it("accepts a single card", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "cards",
      blocks: [heading, paragraph],
    });

    expect(result.success).toBe(true);
  });

  it("accepts four complete cards", () => {
    const result = contentSectionContentSchema.safeParse({
      width: "wide",
      layout: "cards",
      blocks: [
        heading,
        paragraph,
        heading,
        paragraph,
        heading,
        paragraph,
        heading,
        paragraph,
      ],
    });

    expect(result.success).toBe(true);
  });

  it("rejects an incomplete card", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "cards",
      blocks: [heading, paragraph, heading],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a card starting with a paragraph", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "cards",
      blocks: [paragraph, heading],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a card containing two headings", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "cards",
      blocks: [heading, heading],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty card layout", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "cards",
      blocks: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects unsupported layouts", () => {
    const result = contentSectionContentSchema.safeParse({
      layout: "carousel",
      blocks: [heading, paragraph],
    });

    expect(result.success).toBe(false);
  });
});
