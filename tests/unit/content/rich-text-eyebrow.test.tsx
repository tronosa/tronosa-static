import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { articleSchema } from "@/content/schemas/article.schema";

import {
  richTextEyebrowSchema,
  richTextSchema,
  type RichTextInline,
} from "@/content/schemas/rich-text.schema";

import {
  calculateArticleReadingTime,
  extractArticleText,
} from "@/lib/content/article-reading-time";

import { RichText } from "@/components/ui/RichText";

vi.mock("@/components/ui/RichText/RichTextInline", () => ({
  RichTextInline: ({ content }: { content: RichTextInline }) =>
    content.map((item) => item.text).join(""),
}));

describe("RichText eyebrow", () => {
  it.each(["ОД ИЗВОРА ДО ВАС", "OD IZVORA DO VAS", "FROM THE SPRING TO YOU"])(
    "accepts localized eyebrow text: %s",
    (text) => {
      const block = {
        type: "eyebrow",
        text,
      };

      expect(richTextEyebrowSchema.parse(block)).toEqual(block);
    },
  );

  it.each(["", " ", "\n", "\t"])(
    "rejects empty or whitespace-only text: %j",
    (text) => {
      expect(
        richTextEyebrowSchema.safeParse({
          type: "eyebrow",
          text,
        }).success,
      ).toBe(false);
    },
  );

  it("trims surrounding whitespace", () => {
    expect(
      richTextEyebrowSchema.parse({
        type: "eyebrow",
        text: "  From the spring  ",
      }),
    ).toEqual({
      type: "eyebrow",
      text: "From the spring",
    });
  });

  it("rejects custom color overrides", () => {
    expect(
      richTextEyebrowSchema.safeParse({
        type: "eyebrow",
        text: "From the spring",
        color: "primary",
      }).success,
    ).toBe(false);
  });

  it("accepts an eyebrow before a heading", () => {
    expect(
      richTextSchema.safeParse([
        {
          type: "eyebrow",
          text: "From the spring",
        },
        {
          type: "heading",
          level: 2,
          children: [{ text: "Natural spring water" }],
        },
      ]).success,
    ).toBe(true);
  });

  it("does not reset heading hierarchy", () => {
    expect(
      richTextSchema.safeParse([
        {
          type: "heading",
          level: 2,
          children: [{ text: "First heading" }],
        },
        {
          type: "eyebrow",
          text: "From the spring",
        },
        {
          type: "heading",
          level: 4,
          children: [{ text: "Invalid heading level" }],
        },
      ]).success,
    ).toBe(false);
  });

  it("renders an eyebrow using the shared visual style", () => {
    const html = renderToStaticMarkup(
      <RichText
        content={[
          {
            type: "eyebrow",
            text: "From the spring",
          },
        ]}
      />,
    );

    expect(html).toContain("<p");
    expect(html).toContain("From the spring");
    expect(html).toContain("text-xs");
    expect(html).toContain("md:text-sm");
    expect(html).toContain("font-semibold");
    expect(html).toContain("uppercase");
    expect(html).toContain("tracking-[0.18em]");
    expect(html).toContain("text-foreground-bronze");

    expect(html).not.toContain("<h1");
    expect(html).not.toContain("<h2");
  });

  it("preserves rendering of other RichText blocks", () => {
    const html = renderToStaticMarkup(
      <RichText
        content={[
          {
            type: "paragraph",
            children: [{ text: "Paragraph content" }],
          },
          {
            type: "heading",
            level: 2,
            children: [{ text: "Heading content" }],
          },
          {
            type: "list",
            ordered: false,
            items: [[{ text: "Unordered item" }]],
          },
          {
            type: "list",
            ordered: true,
            items: [[{ text: "Ordered item" }]],
          },
        ]}
      />,
    );

    expect(html).toContain("Paragraph content");
    expect(html).toContain("<h2");
    expect(html).toContain("Heading content");
    expect(html).toContain("<ul");
    expect(html).toContain("Unordered item");
    expect(html).toContain("<ol");
    expect(html).toContain("Ordered item");
  });

  it("includes eyebrow text in article reading time", () => {
    const timestamp = "2026-01-10T10:00:00+01:00";

    const article = articleSchema.parse({
      id: "test-article",
      slug: "test-article",
      status: "published",
      category: "nature",

      createdAt: timestamp,
      modifiedAt: timestamp,
      publishedAt: timestamp,

      author: {
        type: "Organization",
        name: "Tronoša",
      },

      preview: {
        title: "Natural spring water",
        description: "Test article description.",
      },

      seo: {
        title: "Natural spring water",
        description: "Test article description.",
      },

      content: {
        sections: [
          {
            id: "test-content",
            type: "content-section",
            content: {
              blocks: [
                {
                  type: "eyebrow",
                  text: "From the spring",
                },
                {
                  type: "heading",
                  level: 2,
                  children: [{ text: "Natural spring water" }],
                },
                {
                  type: "paragraph",
                  children: [{ text: "Water is essential." }],
                },
                {
                  type: "list",
                  ordered: false,
                  items: [[{ text: "Natural origin" }]],
                },
              ],
            },
          },
        ],
      },
    });

    expect(extractArticleText(article)).toEqual([
      "From the spring",
      "Natural spring water",
      "Water is essential.",
      "Natural origin",
    ]);

    expect(calculateArticleReadingTime(article, "en")).toEqual({
      wordCount: 11,
      minutes: 1,
    });
  });
});
