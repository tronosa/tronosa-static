import { z } from "@/lib/validation/zod";

import { contactSubmissionSchema } from "@/lib/contact/contact.schema";

import {
  BUSINESS_INQUIRY_LIMITS,
  BUSINESS_INQUIRY_TYPES,
} from "./business-inquiry.constants";

export const businessInquiryTypeSchema = z.enum(BUSINESS_INQUIRY_TYPES, {
  error: "partnershipType.invalid",
});

export const businessInquirySubmissionSchema = z.strictObject({
  company: z
    .string()
    .trim()
    .min(BUSINESS_INQUIRY_LIMITS.company.min, "company.tooShort")
    .max(BUSINESS_INQUIRY_LIMITS.company.max, "company.tooLong")
    .refine((value) => !/[\r\n]/.test(value), "company.invalid"),

  name: contactSubmissionSchema.shape.name.refine(
    (value) => !/[\r\n]/.test(value),
    "name.invalid",
  ),

  email: contactSubmissionSchema.shape.email,

  phone: z
    .string()
    .trim()
    .max(BUSINESS_INQUIRY_LIMITS.phone.max, "phone.tooLong")
    .refine((value) => {
      if (value.length === 0) {
        return true;
      }

      if (!/^\+?[\d\s().-]+$/.test(value)) {
        return false;
      }

      const digitCount = value.replace(/\D/g, "").length;

      return digitCount >= BUSINESS_INQUIRY_LIMITS.phone.min;
    }, "phone.invalid")
    .default(""),

  city: z
    .string()
    .trim()
    .min(BUSINESS_INQUIRY_LIMITS.city.min, "city.tooShort")
    .max(BUSINESS_INQUIRY_LIMITS.city.max, "city.tooLong")
    .refine((value) => !/[\r\n]/.test(value), "city.invalid"),

  partnershipType: businessInquiryTypeSchema,

  message: z
    .string()
    .trim()
    .min(BUSINESS_INQUIRY_LIMITS.message.min, "message.tooShort")
    .max(BUSINESS_INQUIRY_LIMITS.message.max, "message.tooLong"),
});
