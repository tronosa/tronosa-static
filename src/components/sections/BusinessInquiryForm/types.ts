import type { z } from "zod";

import type {
  BusinessInquiryField,
  BusinessInquiryType,
} from "@/lib/business-inquiry/types";

import type {
  ContactFormLabels,
  ContactCaptchaLanguage,
} from "@/components/sections/ContactForm/types";

import type {
  businessInquiryFormContentSchema,
  businessInquiryFormSectionSchema,
} from "./business-inquiry-form.schema";

export type BusinessInquiryFormContent = z.infer<
  typeof businessInquiryFormContentSchema
>;

export type BusinessInquiryFormSection = z.infer<
  typeof businessInquiryFormSectionSchema
>;

export type BusinessInquiryFormProps = BusinessInquiryFormContent;

export interface BusinessInquiryFormLabels extends Omit<
  ContactFormLabels,
  "fields"
> {
  fields: Record<
    BusinessInquiryField,
    {
      label: string;
      placeholder: string;
    }
  >;

  partnershipTypes: Record<BusinessInquiryType, string>;

  optional: string;
}

export interface BusinessInquiryFormClientProps {
  labels: BusinessInquiryFormLabels;

  configured: boolean;

  captchaLanguage: ContactCaptchaLanguage;

  partnershipType?: BusinessInquiryType;
}
