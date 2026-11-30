import {
  contactSubmissionSchema,
  type ContactSubmission,
} from "@/lib/contact/contact.schema";

import { submitContactForm } from "@/lib/contact/contact.service";

import type { ContactSubmissionResult } from "@/lib/contact/types";

import { businessInquirySubmissionSchema } from "./business-inquiry.schema";

import type { BusinessInquirySubmission, BusinessInquiryType } from "./types";

interface BusinessInquirySubmissionOptions {
  captchaToken?: string;
}

const SUBJECTS = {
  horeca: "HoReCa",

  "private-label": "Private Label",

  "corporate-water": "Corporate Water",

  distribution: "Distribution and Wholesale",
} as const satisfies Record<BusinessInquiryType, string>;

export function toContactSubmission(
  input: BusinessInquirySubmission,
): ContactSubmission {
  const subject = `[Business Inquiry] ${SUBJECTS[input.partnershipType]}`;

  const message = [
    `Company: ${input.company}`,
    `Contact person: ${input.name}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone || "-"}`,
    `City: ${input.city}`,
    `Partnership type: ${SUBJECTS[input.partnershipType]}`,
    "",
    "Message:",
    input.message,
  ].join("\n");

  return {
    name: input.name,
    email: input.email,
    subject,
    message,
  };
}

export async function submitBusinessInquiry(
  input: unknown,
  options: BusinessInquirySubmissionOptions = {},
): Promise<ContactSubmissionResult> {
  const validation = businessInquirySubmissionSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      code: "invalid-input",
    };
  }

  const contactSubmission = toContactSubmission(validation.data);

  const transportValidation =
    contactSubmissionSchema.safeParse(contactSubmission);

  if (!transportValidation.success) {
    return {
      success: false,
      code: "invalid-input",
    };
  }

  return submitContactForm(transportValidation.data, {
    captchaToken: options.captchaToken,
  });
}
