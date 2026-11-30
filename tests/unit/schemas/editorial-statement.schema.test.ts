import { describe, expect, it } from "vitest";

import {
  editorialStatementContentSchema,
  editorialStatementItemSchema,
  editorialStatementSectionSchema,
} from "@/components/sections/EditorialStatement/editorial-statement.schema";

const item = {
  title: "Item title",
  description: "Item description",
};

const columnsContent = {
  layout: "columns",
  title: "Section title",
  items: [item, item],
};

describe("editorialStatementItemSchema", () => {
  it("accepts a valid item", () => {
    expect(editorialStatementItemSchema.safeParse(item).success).toBe(true);
  });

  it.each(["title", "description"] as const)("rejects an empty %s", (field) => {
    expect(
      editorialStatementItemSchema.safeParse({
        ...item,
        [field]: " ",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown fields", () => {
    expect(
      editorialStatementItemSchema.safeParse({
        ...item,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});

describe("editorialStatementContentSchema", () => {
  it.each([2, 3, 4])("accepts columns with %i items", (count) => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        items: Array.from({ length: count }, () => item),
      }).success,
    ).toBe(true);
  });

  it.each([0, 1, 5])("rejects columns with %i items", (count) => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        items: Array.from({ length: count }, () => item),
      }).success,
    ).toBe(false);
  });

  it("accepts an optional description for columns", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        description: "Section description",
      }).success,
    ).toBe(true);
  });

  it("rejects columns without items", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        layout: "columns",
        title: "Section title",
      }).success,
    ).toBe(false);
  });

  it.each(["split", "panel", "statement"] as const)(
    "accepts the %s layout",
    (layout) => {
      expect(
        editorialStatementContentSchema.safeParse({
          layout,
          title: "Section title",
          description: "Section description",
        }).success,
      ).toBe(true);
    },
  );

  it.each(["split", "panel", "statement"] as const)(
    "rejects the %s layout without a description",
    (layout) => {
      expect(
        editorialStatementContentSchema.safeParse({
          layout,
          title: "Section title",
        }).success,
      ).toBe(false);
    },
  );

  it.each(["split", "panel", "statement"] as const)(
    "rejects items in the %s layout",
    (layout) => {
      expect(
        editorialStatementContentSchema.safeParse({
          layout,
          title: "Section title",
          description: "Section description",
          items: [item, item],
        }).success,
      ).toBe(false);
    },
  );

  it("accepts an optional eyebrow", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        eyebrow: "Partnership",
      }).success,
    ).toBe(true);
  });

  it("rejects an empty eyebrow", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        eyebrow: " ",
      }).success,
    ).toBe(false);
  });

  it("rejects an empty title", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        title: " ",
      }).success,
    ).toBe(false);
  });

  it("rejects an unsupported layout", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        layout: "unsupported",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown content fields", () => {
    expect(
      editorialStatementContentSchema.safeParse({
        ...columnsContent,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});

describe("editorialStatementSectionSchema", () => {
  const section = {
    id: "editorial-statement",
    type: "editorial-statement",
    content: columnsContent,
  };

  it("accepts a valid section", () => {
    expect(editorialStatementSectionSchema.safeParse(section).success).toBe(
      true,
    );
  });

  it("rejects an empty section id", () => {
    expect(
      editorialStatementSectionSchema.safeParse({
        ...section,
        id: " ",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid section type", () => {
    expect(
      editorialStatementSectionSchema.safeParse({
        ...section,
        type: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown section fields", () => {
    expect(
      editorialStatementSectionSchema.safeParse({
        ...section,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});
