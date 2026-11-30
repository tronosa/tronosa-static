import { z } from "@/lib/validation/zod";

import { pictureSchema } from "@/components/media/Picture/picture.schema";

export const editorialLinkItemSchema = z.strictObject({
  pageId: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),

  title: z.string().trim().min(1),

  description: z.string().trim().min(1),

  image: pictureSchema,
});

export const editorialLinkCollectionContentSchema = z.strictObject({
  eyebrow: z.string().trim().min(1).optional(),

  title: z.string().trim().min(1),

  description: z.string().trim().min(1).optional(),

  items: z
    .array(editorialLinkItemSchema)
    .min(2)
    .max(6)
    .refine(
      (items) =>
        new Set(items.map(({ pageId }) => pageId)).size === items.length,
      {
        message: "Editorial link collection page IDs must be unique.",
      },
    ),
});

export const editorialLinkCollectionSectionSchema = z.strictObject({
  id: z.string().trim().min(1),

  type: z.literal("editorial-link-collection"),

  content: editorialLinkCollectionContentSchema,
});
