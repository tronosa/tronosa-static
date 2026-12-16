"use client";

import { useLocale } from "next-intl";

import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";

import { Link } from "@/i18n/navigation";

const translations = {
  "sr-Latn": {
    description:
      "Radi zaštite od neželjenih poruka, pre slanja upita potrebno je da izvršite sigurnosnu proveru putem hCaptcha servisa.",
    activate: "Pokrenite sigurnosnu proveru",
    privacy: "Politika privatnosti",
    privacyPath: "/politika-privatnosti",
  },

  "sr-Cyrl": {
    description:
      "Ради заштите од нежељених порука, пре слања упита потребно је да извршите сигурносну проверу путем hCaptcha сервиса.",
    activate: "Покрените сигурносну проверу",
    privacy: "Политика приватности",
    privacyPath: "/politika-privatnosti",
  },

  en: {
    description:
      "To protect against unwanted messages, please complete the hCaptcha security verification before submitting your inquiry.",
    activate: "Start security verification",
    privacy: "Privacy Policy",
    privacyPath: "/privacy-policy",
  },
} as const;

interface ContactCaptchaActivationProps {
  disabled: boolean;
  onActivate: () => void;
}

export function ContactCaptchaActivation({
  disabled,
  onActivate,
}: ContactCaptchaActivationProps) {
  const locale = useLocale();

  const content =
    translations[locale as keyof typeof translations] ??
    translations["sr-Cyrl"];

  return (
    <div className="flex min-w-0 flex-col items-start gap-4">
      <Typography variant="small">
        {content.description}{" "}
        <Link
          href={content.privacyPath}
          className="underline underline-offset-4"
        >
          {content.privacy}
        </Link>
        .
      </Typography>

      <Button
        type="button"
        variant="outline"
        size="md"
        arrow={false}
        disabled={disabled}
        onClick={onActivate}
        className="w-full sm:w-auto"
      >
        {content.activate}
      </Button>
    </div>
  );
}
