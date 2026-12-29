import { z } from "@/lib/validation/zod";

import { richTextSchema } from "@/content/schemas/rich-text.schema";

export const contentSectionWidthSchema = z.enum(["narrow", "medium", "wide"]);

export const contentSectionLayoutSchema = z.enum(["prose", "cards"]);

export const contentSectionDocumentSchema = z.strictObject({
  label: z.string().trim().min(1),

  href: z.string().regex(/^\/documents\/[a-z0-9]+(?:-[a-z0-9]+)*\.(pdf|docx)$/),
});

export const contentSectionContentSchema = z
  .object({
    width: contentSectionWidthSchema.default("narrow"),
    layout: contentSectionLayoutSchema.optional(),
    blocks: richTextSchema,
    document: contentSectionDocumentSchema.optional(),
  })
  .superRefine(({ layout, blocks }, context) => {
    if (layout !== "cards") {
      return;
    }

    if (blocks.length % 2 !== 0) {
      context.addIssue({
        code: "custom",
        path: ["blocks"],
        message: "Card layout requires heading and paragraph pairs.",
      });

      return;
    }

    for (const [index, block] of blocks.entries()) {
      const expectedType = index % 2 === 0 ? "heading" : "paragraph";

      if (block.type !== expectedType) {
        context.addIssue({
          code: "custom",
          path: ["blocks", index, "type"],
          message: `Expected ${expectedType} block.`,
        });
      }
    }
  });

export const contentSectionSchema = z.object({
  id: z.string().trim().min(1),
  type: z.literal("content-section"),
  content: contentSectionContentSchema,
});
