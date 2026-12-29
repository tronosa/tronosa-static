"use client";

import dynamic from "next/dynamic";

import * as Select from "@radix-ui/react-select";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";

import type HCaptchaInstance from "@hcaptcha/react-hcaptcha";

import { Button } from "@/components/ui/Button";
import { ContactCaptchaActivation } from "../ContactForm/ContactCaptchaActivation";

import {
  BUSINESS_INQUIRY_LIMITS,
  BUSINESS_INQUIRY_TYPES,
} from "@/lib/business-inquiry/business-inquiry.constants";

import { CONTACT_LIMITS } from "@/lib/contact/contact.constants";

import { CONTACT_HCAPTCHA_SITE_KEY } from "@/lib/contact/contact.public-config";

import type {
  BusinessInquiryField,
  BusinessInquiryFieldErrors,
  BusinessInquiryType,
  BusinessInquiryValues,
} from "@/lib/business-inquiry/types";

import type { ContactSubmissionStatus } from "@/lib/contact/types";

import {
  businessInquiryFormPanelVariants,
  businessInquiryFormGridVariants,
  businessInquiryFormFieldVariants,
  businessInquiryFormLabelVariants,
  businessInquiryFormOptionalVariants,
  businessInquiryFormControlVariants,
  businessInquiryFormTextareaVariants,
  businessInquiryFormErrorVariants,
  businessInquiryFormHintVariants,
  businessInquiryFormCounterVariants,
  businessInquiryFormStatusVariants,
} from "./business-inquiry-form.variants";

import type { BusinessInquiryFormClientProps } from "./types";

const ContactCaptcha = dynamic(
  () =>
    import("../ContactForm/ContactCaptcha").then(
      (module) => module.ContactCaptcha,
    ),
  {
    ssr: false,
  },
);

const FIELDS = [
  "company",
  "name",
  "email",
  "phone",
  "city",
  "partnershipType",
  "message",
] as const satisfies readonly BusinessInquiryField[];

type TextField = Exclude<BusinessInquiryField, "message" | "partnershipType">;

type FocusTarget = BusinessInquiryField | "captcha";

const FIELD_CONFIG = {
  company: {
    type: "text",
    autoComplete: "organization",
    maxLength: BUSINESS_INQUIRY_LIMITS.company.max,
    required: true,
  },

  name: {
    type: "text",
    autoComplete: "name",
    maxLength: CONTACT_LIMITS.name.max,
    required: true,
  },

  email: {
    type: "email",
    autoComplete: "email",
    maxLength: CONTACT_LIMITS.email.max,
    required: true,
  },

  phone: {
    type: "tel",
    autoComplete: "tel",
    maxLength: BUSINESS_INQUIRY_LIMITS.phone.max,
    required: false,
  },

  city: {
    type: "text",
    autoComplete: "address-level2",
    maxLength: BUSINESS_INQUIRY_LIMITS.city.max,
    required: true,
  },
} as const satisfies Record<
  TextField,
  {
    type: string;
    autoComplete: string;
    maxLength: number;
    required: boolean;
  }
>;

function subscribeToHydration() {
  return () => {};
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

function createInitialValues(
  partnershipType?: BusinessInquiryType,
): BusinessInquiryValues {
  return {
    company: "",
    name: "",
    email: "",
    phone: "",
    city: "",
    partnershipType: partnershipType ?? "",
    message: "",
  };
}

export function BusinessInquiryFormClient({
  labels,
  configured,
  partnershipType,
  captchaLanguage,
}: BusinessInquiryFormClientProps) {
  const formId = useId();

  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot,
  );

  const formRef = useRef<HTMLFormElement>(null);

  const captchaRef = useRef<HCaptchaInstance>(null);

  const captchaContainerRef = useRef<HTMLDivElement>(null);

  const partnershipTriggerRef = useRef<HTMLButtonElement>(null);

  const submittingRef = useRef(false);

  const focusTargetRef = useRef<FocusTarget | null>(null);

  const [values, setValues] = useState<BusinessInquiryValues>(() =>
    createInitialValues(partnershipType),
  );

  const [errors, setErrors] = useState<BusinessInquiryFieldErrors>({});

  const [status, setStatus] = useState<ContactSubmissionStatus>("idle");

  const [statusMessage, setStatusMessage] = useState("");

  const [isValidating, setIsValidating] = useState(false);

  const [captchaRequested, setCaptchaRequested] = useState(false);

  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const [captchaError, setCaptchaError] = useState("");

  const isBusy = isValidating || status === "submitting";

  const disabled = !isHydrated || !configured || isBusy;

  const captchaId = `${formId}-captcha`;

  useLayoutEffect(() => {
    if (disabled) {
      return;
    }

    const target = focusTargetRef.current;

    if (!target) {
      return;
    }

    focusTargetRef.current = null;

    if (target === "captcha") {
      captchaContainerRef.current?.focus();
      return;
    }

    if (target === "partnershipType") {
      partnershipTriggerRef.current?.focus();
      return;
    }

    const control = formRef.current?.elements.namedItem(target);

    if (control instanceof HTMLElement) {
      control.focus();
    }
  });

  function getFieldId(field: BusinessInquiryField) {
    return `${formId}-${field}`;
  }

  function requestCaptcha() {
    if (isHydrated && configured) {
      setCaptchaRequested(true);
    }
  }

  function updateField<Field extends BusinessInquiryField>(
    field: Field,
    value: BusinessInquiryValues[Field],
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    if (status === "success" || status === "error") {
      setStatus("idle");
      setStatusMessage("");
    }
  }

  function handleCaptchaVerify(token: string) {
    setCaptchaToken(token);
    setCaptchaError("");
  }

  function handleCaptchaExpire() {
    setCaptchaToken(null);

    if (!submittingRef.current) {
      setCaptchaError(labels.captcha.expired);
    }
  }

  function handleCaptchaError() {
    setCaptchaToken(null);

    if (!submittingRef.current) {
      setCaptchaError(labels.captcha.error);
    }
  }

  function resetCaptcha() {
    setCaptchaToken(null);
    captchaRef.current?.resetCaptcha();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isHydrated || !configured || submittingRef.current || !captchaToken) {
      return;
    }

    submittingRef.current = true;
    focusTargetRef.current = null;

    setIsValidating(true);
    setStatus("idle");
    setStatusMessage("");

    let shouldResetCaptcha = false;

    try {
      const { businessInquirySubmissionSchema } =
        await import("@/lib/business-inquiry/business-inquiry.schema");

      const validation = businessInquirySubmissionSchema.safeParse(values);

      if (!validation.success) {
        const fieldErrors: BusinessInquiryFieldErrors = {};

        for (const issue of validation.error.issues) {
          const field = issue.path[0];

          if (
            typeof field === "string" &&
            FIELDS.includes(field as BusinessInquiryField)
          ) {
            const businessField = field as BusinessInquiryField;

            fieldErrors[businessField] ??=
              labels.validation[issue.message] ?? labels.required;
          }
        }

        setErrors(fieldErrors);

        const firstInvalidField = FIELDS.find((field) => fieldErrors[field]);

        if (firstInvalidField) {
          focusTargetRef.current = firstInvalidField;
        }

        setStatus("error");
        setStatusMessage(labels.required);

        return;
      }

      setErrors({});

      if (!captchaToken) {
        setCaptchaError(labels.captcha.required);
        focusTargetRef.current = "captcha";

        return;
      }

      setCaptchaError("");
      setStatus("submitting");
      setStatusMessage(labels.submitting);

      const { submitBusinessInquiry } =
        await import("@/lib/business-inquiry/business-inquiry.service");

      shouldResetCaptcha = true;

      const result = await submitBusinessInquiry(validation.data, {
        captchaToken,
      });

      if (result.success) {
        setValues(createInitialValues(partnershipType));
        setErrors({});
        setStatus("success");
        setStatusMessage(labels.success);

        return;
      }

      setStatus("error");

      switch (result.code) {
        case "verification-failed":
          setCaptchaError(labels.captcha.required);
          setStatusMessage(labels.captcha.required);
          focusTargetRef.current = "captcha";
          break;

        case "rate-limited":
          setStatusMessage(labels.rateLimited);
          break;

        case "configuration-error":
        case "service-unavailable":
          setStatusMessage(labels.unavailable);
          break;

        default:
          setStatusMessage(labels.error);
      }
    } catch {
      setStatus("error");
      setStatusMessage(labels.error);
    } finally {
      try {
        if (shouldResetCaptcha) {
          resetCaptcha();
        }
      } catch {
        setCaptchaError(labels.captcha.error);
      } finally {
        submittingRef.current = false;
        setIsValidating(false);
      }
    }
  }

  function renderField(field: TextField) {
    const id = getFieldId(field);
    const error = errors[field];
    const config = FIELD_CONFIG[field];

    return (
      <div className={businessInquiryFormFieldVariants()}>
        <label htmlFor={id} className={businessInquiryFormLabelVariants()}>
          {labels.fields[field].label}

          {config.required ? (
            <span aria-hidden="true"> *</span>
          ) : (
            <span className={businessInquiryFormOptionalVariants()}>
              ({labels.optional})
            </span>
          )}
        </label>

        <input
          id={id}
          name={field}
          type={config.type}
          autoComplete={config.autoComplete}
          required={config.required}
          disabled={disabled}
          maxLength={config.maxLength}
          value={values[field]}
          placeholder={labels.fields[field].placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => updateField(field, event.target.value)}
          className={businessInquiryFormControlVariants({
            invalid: Boolean(error),
          })}
        />

        {error && (
          <p id={`${id}-error`} className={businessInquiryFormErrorVariants()}>
            {error}
          </p>
        )}
      </div>
    );
  }

  const partnershipId = getFieldId("partnershipType");

  const partnershipError = errors.partnershipType;

  const messageId = getFieldId("message");

  return (
    <form
      ref={formRef}
      method="post"
      noValidate
      onSubmit={handleSubmit}
      aria-label={labels.submit}
      aria-busy={isBusy}
      data-business-inquiry-client
      className={businessInquiryFormPanelVariants()}
    >
      <div className={businessInquiryFormGridVariants()}>
        {renderField("company")}
        {renderField("name")}
      </div>

      <div className={businessInquiryFormGridVariants()}>
        {renderField("email")}
        {renderField("phone")}
      </div>

      <div className={businessInquiryFormGridVariants()}>
        {renderField("city")}

        <div className={businessInquiryFormFieldVariants()}>
          <label
            htmlFor={partnershipId}
            className={businessInquiryFormLabelVariants()}
          >
            {labels.fields.partnershipType.label}
            <span aria-hidden="true"> *</span>
          </label>

          {partnershipType ? (
            <input
              id={partnershipId}
              type="text"
              value={labels.partnershipTypes[partnershipType]}
              readOnly
              disabled={disabled}
              className={businessInquiryFormControlVariants()}
            />
          ) : (
            <Select.Root
              name="partnershipType"
              value={values.partnershipType}
              required
              disabled={disabled}
              onValueChange={(value) => {
                if (
                  BUSINESS_INQUIRY_TYPES.includes(value as BusinessInquiryType)
                ) {
                  updateField("partnershipType", value as BusinessInquiryType);
                }
              }}
            >
              <Select.Trigger
                ref={partnershipTriggerRef}
                id={partnershipId}
                aria-invalid={Boolean(partnershipError)}
                aria-describedby={
                  partnershipError ? `${partnershipId}-error` : undefined
                }
                className={[
                  businessInquiryFormControlVariants({
                    invalid: Boolean(partnershipError),
                  }),
                  "flex items-center justify-between gap-3",
                  "text-left",
                ].join(" ")}
              >
                <Select.Value
                  placeholder={labels.fields.partnershipType.placeholder}
                />

                <Select.Icon asChild>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="size-4 shrink-0"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </Select.Icon>
              </Select.Trigger>

              <Select.Portal>
                <Select.Content
                  position="popper"
                  sideOffset={6}
                  collisionPadding={12}
                  className={[
                    "z-50 overflow-hidden",
                    "rounded-xl border border-border",
                    "bg-background text-foreground shadow-lg",
                    "min-w-(--radix-select-trigger-width)",
                    "max-w-(--radix-select-content-available-width)",
                    "max-h-(--radix-select-content-available-height)",
                  ].join(" ")}
                >
                  <Select.Viewport className="p-1">
                    {BUSINESS_INQUIRY_TYPES.map((type) => (
                      <Select.Item
                        key={type}
                        value={type}
                        className={[
                          "relative flex min-h-11",
                          "cursor-pointer select-none",
                          "items-center justify-between",
                          "gap-3 rounded-lg px-3 py-2",
                          "text-sm outline-none",
                          "data-highlighted:bg-primary",
                          "data-highlighted:text-primary-foreground",
                        ].join(" ")}
                      >
                        <Select.ItemText>
                          {labels.partnershipTypes[type]}
                        </Select.ItemText>

                        <Select.ItemIndicator>
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            className="size-4"
                          >
                            <path d="m5 12 4 4L19 6" />
                          </svg>
                        </Select.ItemIndicator>
                      </Select.Item>
                    ))}
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          )}

          {partnershipError && (
            <p
              id={`${partnershipId}-error`}
              className={businessInquiryFormErrorVariants()}
            >
              {partnershipError}
            </p>
          )}
        </div>
      </div>

      <div className={businessInquiryFormFieldVariants()}>
        <label
          htmlFor={messageId}
          className={businessInquiryFormLabelVariants()}
        >
          {labels.fields.message.label}
          <span aria-hidden="true"> *</span>
        </label>

        <textarea
          id={messageId}
          name="message"
          required
          disabled={disabled}
          maxLength={BUSINESS_INQUIRY_LIMITS.message.max}
          value={values.message}
          placeholder={labels.fields.message.placeholder}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message
              ? `${messageId}-error ${messageId}-count`
              : `${messageId}-count`
          }
          onChange={(event) => updateField("message", event.target.value)}
          className={[
            businessInquiryFormControlVariants({
              invalid: Boolean(errors.message),
            }),
            businessInquiryFormTextareaVariants(),
          ].join(" ")}
        />

        <div
          id={`${messageId}-count`}
          className={businessInquiryFormCounterVariants()}
        >
          {values.message.length} / {BUSINESS_INQUIRY_LIMITS.message.max}
        </div>

        {errors.message && (
          <p
            id={`${messageId}-error`}
            className={businessInquiryFormErrorVariants()}
          >
            {errors.message}
          </p>
        )}
      </div>

      <p className={businessInquiryFormHintVariants()}>{labels.privacy}</p>

      {configured && (
        <noscript>
          <p className={businessInquiryFormErrorVariants()}>
            {labels.unavailable}
          </p>
        </noscript>
      )}

      {configured && (
        <div
          ref={captchaContainerRef}
          role="group"
          tabIndex={-1}
          aria-labelledby={`${captchaId}-label`}
          aria-describedby={captchaError ? `${captchaId}-error` : undefined}
          className={businessInquiryFormFieldVariants()}
        >
          <p
            id={`${captchaId}-label`}
            className={businessInquiryFormLabelVariants()}
          >
            {labels.captcha.label}
          </p>

          <div
            className={captchaRequested ? "min-h-36 min-w-0" : "min-w-0"}
            inert={isBusy}
          >
            {captchaRequested ? (
              <ContactCaptcha
                captchaRef={captchaRef}
                sitekey={CONTACT_HCAPTCHA_SITE_KEY}
                languageOverride={captchaLanguage}
                reCaptchaCompat={false}
                theme="light"
                size="compact"
                onVerify={handleCaptchaVerify}
                onExpire={handleCaptchaExpire}
                onChalExpired={handleCaptchaExpire}
                onError={handleCaptchaError}
              />
            ) : (
              <ContactCaptchaActivation
                disabled={disabled}
                onActivate={requestCaptcha}
              />
            )}
          </div>

          <p
            id={`${captchaId}-error`}
            role="status"
            aria-live="polite"
            className={
              captchaError ? businessInquiryFormErrorVariants() : "sr-only"
            }
          >
            {captchaError}
          </p>
        </div>
      )}

      <div>
        <Button
          type="submit"
          variant="outline"
          size="lg"
          arrow={!isBusy}
          disabled={disabled || !captchaToken}
          aria-busy={isBusy}
          className="w-full sm:w-auto"
        >
          {isBusy ? labels.submitting : labels.submit}
        </Button>
      </div>

      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={businessInquiryFormStatusVariants({
          status: configured ? status : "error",
        })}
      >
        {configured ? statusMessage : labels.unavailable}
      </p>
    </form>
  );
}
