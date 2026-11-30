import { useId } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Typography } from "@/components/ui/Typography";
import { Picture } from "@/components/media/Picture";

import {
  getContactConfig,
  isContactCaptchaConfigured,
} from "@/lib/contact/contact.config";

import { IMAGE_QUALITY } from "@/lib/media/image-quality";
import { IMAGE_SIZES } from "@/lib/media/image-sizes";

import { BusinessInquiryFormClient } from "./BusinessInquiryFormClient";

import {
  businessInquiryFormVariants,
  businessInquiryFormLayoutVariants,
  businessInquiryFormHeaderVariants,
  businessInquiryFormEyebrowVariants,
  businessInquiryFormMarkerVariants,
  businessInquiryFormTitleVariants,
  businessInquiryFormDescriptionVariants,
  businessInquiryFormMediaVariants,
} from "./business-inquiry-form.variants";

import type {
  BusinessInquiryFormLabels,
  BusinessInquiryFormProps,
} from "./types";

export function BusinessInquiryForm(props: BusinessInquiryFormProps) {
  const headingId = useId();

  return <BusinessInquiryFormSection {...props} headingId={headingId} />;
}

async function BusinessInquiryFormSection({
  eyebrow,
  title,
  description,
  image,
  anchorId,
  partnershipType,
  headingId,
}: BusinessInquiryFormProps & {
  headingId: string;
}) {
  const [t, contact, locale] = await Promise.all([
    getTranslations("BusinessInquiryForm"),
    getTranslations("ContactForm"),
    getLocale(),
  ]);

  const labels: BusinessInquiryFormLabels = {
    fields: {
      company: {
        label: t("fields.company.label"),
        placeholder: t("fields.company.placeholder"),
      },

      name: {
        label: t("fields.name.label"),
        placeholder: t("fields.name.placeholder"),
      },

      email: {
        label: contact("fields.email.label"),
        placeholder: contact("fields.email.placeholder"),
      },

      phone: {
        label: t("fields.phone.label"),
        placeholder: t("fields.phone.placeholder"),
      },

      city: {
        label: t("fields.city.label"),
        placeholder: t("fields.city.placeholder"),
      },

      partnershipType: {
        label: t("fields.partnershipType.label"),
        placeholder: t("fields.partnershipType.placeholder"),
      },

      message: {
        label: contact("fields.message.label"),
        placeholder: t("fields.message.placeholder"),
      },
    },

    partnershipTypes: {
      horeca: t("partnershipTypes.horeca"),
      "private-label": t("partnershipTypes.private-label"),
      "corporate-water": t("partnershipTypes.corporate-water"),
      distribution: t("partnershipTypes.distribution"),
    },

    validation: {
      "company.tooShort": t("validation.company.tooShort"),
      "company.tooLong": t("validation.company.tooLong"),
      "company.invalid": t("validation.company.invalid"),

      "name.tooShort": contact("validation.name.tooShort"),
      "name.tooLong": contact("validation.name.tooLong"),
      "name.invalid": t("validation.name.invalid"),

      "email.invalid": contact("validation.email.invalid"),
      "email.tooLong": contact("validation.email.tooLong"),

      "phone.invalid": t("validation.phone.invalid"),
      "phone.tooLong": t("validation.phone.tooLong"),

      "city.tooShort": t("validation.city.tooShort"),
      "city.tooLong": t("validation.city.tooLong"),
      "city.invalid": t("validation.city.invalid"),

      "partnershipType.invalid": t("validation.partnershipType.invalid"),

      "message.tooShort": contact("validation.message.tooShort"),

      "message.tooLong": t("validation.message.tooLong"),
    },

    captcha: {
      label: contact("captcha.label"),
      required: contact("captcha.required"),
      expired: contact("captcha.expired"),
      error: contact("captcha.error"),
    },

    submit: t("submit"),
    submitting: contact("submitting"),
    success: t("success"),
    error: contact("error"),
    rateLimited: contact("rateLimited"),
    unavailable: contact("unavailable"),
    required: contact("required"),
    privacy: contact("privacy"),
    optional: t("optional"),
  };

  const configured =
    getContactConfig() !== null && isContactCaptchaConfigured();

  return (
    <Section
      id={anchorId}
      aria-labelledby={headingId}
      data-business-inquiry-form
      className={businessInquiryFormVariants()}
    >
      <Container size="wide">
        <div className={businessInquiryFormLayoutVariants()}>
          <header className={businessInquiryFormHeaderVariants()}>
            {eyebrow && (
              <Typography
                as="p"
                variant="caption"
                tone="accent"
                weight="semibold"
                className={businessInquiryFormEyebrowVariants()}
              >
                <span
                  aria-hidden="true"
                  className={businessInquiryFormMarkerVariants()}
                />

                {eyebrow}
              </Typography>
            )}

            <Typography
              as="h2"
              id={headingId}
              variant="display"
              tone="accent"
              weight="medium"
              className={businessInquiryFormTitleVariants()}
            >
              {title}
            </Typography>

            <Typography
              as="p"
              variant="lead"
              className={businessInquiryFormDescriptionVariants()}
            >
              {description}
            </Typography>

            {image && (
              <div className={businessInquiryFormMediaVariants()}>
                <Picture
                  {...image}
                  ratio="fill"
                  fit="cover"
                  sizes={IMAGE_SIZES.businessInquiryForm}
                  quality={IMAGE_QUALITY.editorial}
                  loading="lazy"
                  fetchPriority="auto"
                  imageClassName="object-cover"
                />
              </div>
            )}
          </header>

          <BusinessInquiryFormClient
            labels={labels}
            configured={configured}
            partnershipType={partnershipType}
            captchaLanguage={locale === "en" ? "en" : "sr"}
          />
        </div>
      </Container>
    </Section>
  );
}
