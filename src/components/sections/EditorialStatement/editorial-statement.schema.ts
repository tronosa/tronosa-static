import { z } from "@/lib/validation/zod";

const textSchema = z.string().trim().min(1);

const statementBaseSchema = z.strictObject({
  eyebrow: textSchema.optional(),
  title: textSchema,
});

export const editorialStatementItemSchema = z.strictObject({
  title: textSchema,
  description: textSchema,
});

export const editorialStatementContentSchema = z.discriminatedUnion("layout", [
  statementBaseSchema.extend({
    layout: z.literal("columns"),
    description: textSchema.optional(),
    items: z.array(editorialStatementItemSchema).min(2).max(4),
  }),

  statementBaseSchema.extend({
    layout: z.literal("split"),
    description: textSchema,
  }),

  statementBaseSchema.extend({
    layout: z.literal("panel"),
    description: textSchema,
  }),

  statementBaseSchema.extend({
    layout: z.literal("statement"),
    description: textSchema,
  }),
]);

export const editorialStatementSectionSchema = z.strictObject({
  id: textSchema,
  type: z.literal("editorial-statement"),
  content: editorialStatementContentSchema,
});
