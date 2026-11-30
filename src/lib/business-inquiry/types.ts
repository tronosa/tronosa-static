import type { z } from "zod";

import type {
  businessInquiryTypeSchema,
  businessInquirySubmissionSchema,
} from "./business-inquiry.schema";

export type BusinessInquiryType = z.infer<typeof businessInquiryTypeSchema>;

export type BusinessInquirySubmission = z.infer<
  typeof businessInquirySubmissionSchema
>;

export type BusinessInquiryField = keyof BusinessInquirySubmission;

export type BusinessInquiryFieldErrors = Partial<
  Record<BusinessInquiryField, string>
>;

export type BusinessInquiryValues = Omit<
  BusinessInquirySubmission,
  "partnershipType"
> & {
  partnershipType: BusinessInquiryType | "";
};
