import { z } from "@/lib/validation/zod";
import { richTextInlineSchema } from "@/content/schemas/rich-text.schema";

export const faqContentSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1).optional(),
  items: z
    .array(
      z.object({
        question: z.string().trim().min(1),
        answer: z.union([z.string().trim().min(1), richTextInlineSchema]),
      }),
    )
    .min(1),
});

export const faqSectionSchema = z.object({
  id: z.string().trim().min(1),
  type: z.literal("faq"),
  content: faqContentSchema,
});
