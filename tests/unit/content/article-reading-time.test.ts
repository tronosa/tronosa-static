import { describe, expect, it } from "vitest";

import { articleSchema } from "@/content/schemas/article.schema";

import {
  calculateArticleReadingTime,
  extractArticleText,
} from "@/lib/content/article-reading-time";

function createArticle(sections: unknown[] = []) {
  return articleSchema.parse({
    id: "test-article",
    slug: "test-article",
    category: "nature",
    status: "published",
    featured: false,

    author: {
      name: "Test author",
    },

    createdAt: "2026-01-01T10:00:00+01:00",
    publishedAt: "2026-01-02T10:00:00+01:00",
    modifiedAt: "2026-01-03T10:00:00+01:00",

    seo: {
      title: "Test article",
      description: "Test article description.",
    },

    preview: {
      title: "Preview title",
      description: "Preview description.",
    },

    content: {
      sections,
    },
  });
}

describe("Article text extraction", () => {
  it("returns empty content for an article without sections", () => {
    const article = createArticle();

    expect(extractArticleText(article)).toEqual([]);
  });

  it("extracts an explicitly configured hero title", () => {
    const article = createArticle([
      {
        id: "article-hero",
        type: "article-hero",
        content: {
          backgroundText: "Background",
          title: [{ text: "Natural " }, { text: "spring water", bold: true }],
        },
      },
    ]);

    expect(extractArticleText(article)).toEqual([
      "Natural spring water",
      "Preview description.",
    ]);
  });

  it("falls back to the preview title when the hero title is missing", () => {
    const article = createArticle([
      {
        id: "article-hero",
        type: "article-hero",
        content: {
          backgroundText: "Background",
        },
      },
    ]);

    expect(extractArticleText(article)).toEqual([
      "Preview title",
      "Preview description.",
    ]);
  });

  it("extracts heading and paragraph content", () => {
    const article = createArticle([
      {
        id: "article-content",
        type: "content-section",
        content: {
          blocks: [
            {
              type: "heading",
              level: 2,
              children: [{ text: "Natural origin" }],
            },
            {
              type: "paragraph",
              children: [
                { text: "Water is " },
                { text: "essential.", bold: true },
              ],
            },
          ],
        },
      },
    ]);

    expect(extractArticleText(article)).toEqual([
      "Natural origin",
      "Water is essential.",
    ]);
  });

  it("extracts eyebrow content", () => {
    const article = createArticle([
      {
        id: "article-content",
        type: "content-section",
        content: {
          blocks: [
            {
              type: "eyebrow",
              text: "Natural origin",
            },
          ],
        },
      },
    ]);

    expect(extractArticleText(article)).toEqual(["Natural origin"]);
  });

  it("extracts list items with line separators", () => {
    const article = createArticle([
      {
        id: "article-content",
        type: "content-section",
        content: {
          blocks: [
            {
              type: "list",
              ordered: false,
              items: [
                [{ text: "First item" }],
                [{ text: "Second " }, { text: "item", bold: true }],
                [{ text: "Third item" }],
              ],
            },
          ],
        },
      },
    ]);

    expect(extractArticleText(article)).toEqual([
      "First item\nSecond item\nThird item",
    ]);
  });

  it("ignores sections without readable article content", () => {
    const article = createArticle([
      {
        id: "article-metadata",
        type: "article-metadata",
      },
      {
        id: "related-posts",
        type: "related-posts",
      },
    ]);

    expect(extractArticleText(article)).toEqual([]);
  });

  it("preserves the order of readable content across sections", () => {
    const article = createArticle([
      {
        id: "article-hero",
        type: "article-hero",
        content: {
          backgroundText: "Background",
          title: [{ text: "Article title" }],
        },
      },
      {
        id: "article-metadata",
        type: "article-metadata",
      },
      {
        id: "article-content",
        type: "content-section",
        content: {
          blocks: [
            {
              type: "paragraph",
              children: [{ text: "Article body." }],
            },
          ],
        },
      },
    ]);

    expect(extractArticleText(article)).toEqual([
      "Article title",
      "Preview description.",
      "Article body.",
    ]);
  });
});

describe("Article reading time", () => {
  it("returns a minimum reading time for an empty article", () => {
    const article = createArticle();

    expect(calculateArticleReadingTime(article, "en")).toEqual({
      wordCount: 0,
      minutes: 1,
    });
  });

  it.each([
    ["sr-Cyrl", "Вода је део природе.", 4],
    ["sr-Latn", "Voda je deo prirode.", 4],
    ["en", "Water is part of nature.", 5],
  ])("calculates reading time for locale %s", (locale, text, wordCount) => {
    const article = createArticle([
      {
        id: "article-content",
        type: "content-section",
        content: {
          blocks: [
            {
              type: "paragraph",
              children: [{ text }],
            },
          ],
        },
      },
    ]);

    expect(calculateArticleReadingTime(article, locale)).toEqual({
      wordCount,
      minutes: 1,
    });
  });

  it.each([
    [200, 1],
    [201, 2],
    [400, 2],
    [401, 3],
  ])("estimates %i words as %i minutes", (wordCount, minutes) => {
    const text = Array.from({ length: wordCount }, () => "water").join(" ");

    const article = createArticle([
      {
        id: "article-content",
        type: "content-section",
        content: {
          blocks: [
            {
              type: "paragraph",
              children: [{ text }],
            },
          ],
        },
      },
    ]);

    expect(calculateArticleReadingTime(article, "en")).toEqual({
      wordCount,
      minutes,
    });
  });
});
