import { z } from "@/lib/validation/zod";

import { pictureSchema } from "@/components/media/Picture/picture.schema";

const editorialHeroCtaSchema = z.strictObject({
  label: z.string().trim().min(1),

  targetId: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/),
});

export const editorialHeroContentSchema = z.strictObject({
  eyebrow: z.string().trim().min(1).optional(),

  title: z.string().trim().min(1),

  description: z.string().trim().min(1).optional(),

  image: pictureSchema,

  imagePosition: z.enum(["left", "right"]).default("right"),

  imageRatio: z.enum(["portrait", "square"]).default("portrait"),

  layout: z.enum(["balanced", "text-dominant"]).default("text-dominant"),

  cta: editorialHeroCtaSchema.optional(),
});

export const editorialHeroSectionSchema = z.strictObject({
  id: z.string().trim().min(1),

  type: z.literal("editorial-hero"),

  content: editorialHeroContentSchema,
});
