import { describe, expect, it } from "vitest";

import {
  editorialLinkItemSchema,
  editorialLinkCollectionContentSchema,
  editorialLinkCollectionSectionSchema,
} from "@/components/sections/EditorialLinkCollection/editorial-link-collection.schema";

const validImage = {
  alt: "",
  desktop: {
    src: "/images/placeholder.webp",
    width: 1200,
    height: 900,
  },
};

function createItem(pageId: string) {
  return {
    pageId,
    title: `Title for ${pageId}`,
    description: `Description for ${pageId}`,
    image: validImage,
  };
}

const validContent = {
  eyebrow: "Partnership opportunities",
  title: "Find the right partnership",
  description: "Explore our partnership opportunities.",
  items: [
    createItem("first-page"),
    createItem("second-page"),
    createItem("third-page"),
    createItem("fourth-page"),
  ],
};

describe("Editorial link item schema", () => {
  it("accepts a valid link item", () => {
    expect(
      editorialLinkItemSchema.safeParse(createItem("first-page")).success,
    ).toBe(true);
  });

  it.each([
    "",
    " ",
    "FirstPage",
    "/first-page",
    "first_page",
    "first--page",
    "first-page-",
    "-first-page",
    "https://example.com",
    "javascript:alert(1)",
  ])("rejects an invalid page ID: %j", (pageId) => {
    expect(
      editorialLinkItemSchema.safeParse({
        ...createItem("first-page"),
        pageId,
      }).success,
    ).toBe(false);
  });

  it.each(["title", "description"] as const)("rejects an empty %s", (field) => {
    expect(
      editorialLinkItemSchema.safeParse({
        ...createItem("first-page"),
        [field]: " ",
      }).success,
    ).toBe(false);
  });

  it("trims textual values", () => {
    const item = editorialLinkItemSchema.parse({
      ...createItem("first-page"),
      pageId: " first-page ",
      title: " Example title ",
      description: " Example description ",
    });

    expect(item.pageId).toBe("first-page");
    expect(item.title).toBe("Example title");
    expect(item.description).toBe("Example description");
  });

  it("rejects an item without an image", () => {
    expect(
      editorialLinkItemSchema.safeParse({
        pageId: "first-page",
        title: "Example title",
        description: "Example description",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid image source", () => {
    expect(
      editorialLinkItemSchema.safeParse({
        ...createItem("first-page"),
        image: {
          ...validImage,
          desktop: {
            ...validImage.desktop,
            width: 0,
          },
        },
      }).success,
    ).toBe(false);
  });

  it("accepts decorative images", () => {
    expect(
      editorialLinkItemSchema.safeParse({
        ...createItem("first-page"),
        image: {
          ...validImage,
          alt: "",
        },
      }).success,
    ).toBe(true);
  });

  it("rejects an arbitrary href", () => {
    expect(
      editorialLinkItemSchema.safeParse({
        ...createItem("first-page"),
        href: "https://example.com",
      }).success,
    ).toBe(false);
  });
});

describe("Editorial link collection content schema", () => {
  it("accepts a valid collection", () => {
    expect(
      editorialLinkCollectionContentSchema.safeParse(validContent).success,
    ).toBe(true);
  });

  it("accepts content without optional fields", () => {
    expect(
      editorialLinkCollectionContentSchema.safeParse({
        title: validContent.title,
        items: validContent.items,
      }).success,
    ).toBe(true);
  });

  it("preserves the editorial item order", () => {
    const result = editorialLinkCollectionContentSchema.parse(validContent);

    expect(result.items.map(({ pageId }) => pageId)).toEqual([
      "first-page",
      "second-page",
      "third-page",
      "fourth-page",
    ]);
  });

  it.each([2, 3, 4, 5, 6])("accepts a collection with %i items", (count) => {
    const items = Array.from({ length: count }, (_, index) =>
      createItem(`page-${index + 1}`),
    );

    expect(
      editorialLinkCollectionContentSchema.safeParse({
        ...validContent,
        items,
      }).success,
    ).toBe(true);
  });

  it.each([0, 1, 7, 10])("rejects a collection with %i items", (count) => {
    const items = Array.from({ length: count }, (_, index) =>
      createItem(`page-${index + 1}`),
    );

    expect(
      editorialLinkCollectionContentSchema.safeParse({
        ...validContent,
        items,
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate page IDs", () => {
    expect(
      editorialLinkCollectionContentSchema.safeParse({
        ...validContent,
        items: [createItem("first-page"), createItem("first-page")],
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate page IDs after trimming", () => {
    expect(
      editorialLinkCollectionContentSchema.safeParse({
        ...validContent,
        items: [createItem("first-page"), createItem(" first-page ")],
      }).success,
    ).toBe(false);
  });

  it.each(["title", "eyebrow", "description"] as const)(
    "rejects an empty %s",
    (field) => {
      expect(
        editorialLinkCollectionContentSchema.safeParse({
          ...validContent,
          [field]: " ",
        }).success,
      ).toBe(false);
    },
  );

  it("rejects arbitrary presentation configuration", () => {
    expect(
      editorialLinkCollectionContentSchema.safeParse({
        ...validContent,
        columns: 8,
        className: "hidden",
      }).success,
    ).toBe(false);
  });
});

describe("Editorial link collection section schema", () => {
  it("accepts a valid section", () => {
    expect(
      editorialLinkCollectionSectionSchema.safeParse({
        id: "example-collection",
        type: "editorial-link-collection",
        content: validContent,
      }).success,
    ).toBe(true);
  });

  it("rejects an invalid section type", () => {
    expect(
      editorialLinkCollectionSectionSchema.safeParse({
        id: "example-collection",
        type: "card-slider",
        content: validContent,
      }).success,
    ).toBe(false);
  });

  it("rejects an empty section ID", () => {
    expect(
      editorialLinkCollectionSectionSchema.safeParse({
        id: " ",
        type: "editorial-link-collection",
        content: validContent,
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported section fields", () => {
    expect(
      editorialLinkCollectionSectionSchema.safeParse({
        id: "example-collection",
        type: "editorial-link-collection",
        content: validContent,
        unknown: true,
      }).success,
    ).toBe(false);
  });
});
