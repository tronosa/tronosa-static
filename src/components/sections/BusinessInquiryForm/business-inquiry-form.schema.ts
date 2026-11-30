import { z } from "@/lib/validation/zod";

import { pictureSchema } from "@/components/media/Picture/picture.schema";

import { BUSINESS_INQUIRY_TYPES } from "@/lib/business-inquiry/business-inquiry.constants";

export const businessInquiryFormContentSchema = z.strictObject({
  eyebrow: z.string().trim().min(1).optional(),

  title: z.string().trim().min(1),

  description: z.string().trim().min(1),

  image: pictureSchema.optional(),

  partnershipType: z.enum(BUSINESS_INQUIRY_TYPES).optional(),

  anchorId: z
    .string()
    .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
    .default("business-inquiry"),
});

export const businessInquiryFormSectionSchema = z.strictObject({
  id: z.string().trim().min(1),

  type: z.literal("business-inquiry-form"),

  content: businessInquiryFormContentSchema,
});
