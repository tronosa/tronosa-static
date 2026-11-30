import { cva } from "class-variance-authority";

export const businessInquiryFormVariants = cva([
  "relative min-w-0",
  "scroll-mt-28 lg:scroll-mt-36",
]);

export const businessInquiryFormLayoutVariants = cva([
  "grid min-w-0 grid-cols-1 items-start",
  "gap-10 md:gap-14",
  "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]",
  "lg:gap-16 xl:gap-24",
]);

export const businessInquiryFormHeaderVariants = cva([
  "flex min-w-0 flex-col",
  "gap-5 md:gap-6",
]);

export const businessInquiryFormEyebrowVariants = cva([
  "inline-flex items-center gap-3",
  "uppercase tracking-[0.16em]",
]);

export const businessInquiryFormMarkerVariants = cva([
  "h-px w-8 shrink-0 bg-current",
  "md:w-10",
]);

export const businessInquiryFormTitleVariants = cva([
  "max-w-xl",
  "text-balance wrap-break-word",
]);

export const businessInquiryFormDescriptionVariants = cva([
  "max-w-lg",
  "text-pretty wrap-break-word",
]);

export const businessInquiryFormMediaVariants = cva([
  "relative isolate min-w-0",
  "mt-3 md:mt-5",
  "aspect-4/3 lg:aspect-3/4",
  "overflow-hidden",
  "rounded-2xl md:rounded-3xl",
  "bg-surface-muted",
]);

export const businessInquiryFormPanelVariants = cva([
  "flex min-w-0 flex-col",
  "gap-6 md:gap-8",
  "rounded-2xl md:rounded-3xl",
  "border border-border",
  "p-5 sm:p-8 xl:p-10",
]);

export const businessInquiryFormGridVariants = cva([
  "grid min-w-0 grid-cols-1",
  "gap-5",
  "sm:grid-cols-2",
]);

export const businessInquiryFormFieldVariants = cva([
  "flex min-w-0 flex-col gap-2",
]);

export const businessInquiryFormLabelVariants = cva([
  "text-sm font-medium leading-relaxed",
]);

export const businessInquiryFormOptionalVariants = cva([
  "ml-2 text-xs font-normal",
  "text-current/70",
]);

export const businessInquiryFormControlVariants = cva(
  [
    "w-full min-w-0",
    "min-h-12 rounded-xl",
    "border bg-transparent",
    "px-4 py-3 text-base",
    "text-foreground",
    "placeholder:text-foreground/80",
    "data-placeholder:text-foreground/80",
    "focus-visible:outline-2",
    "focus-visible:outline-offset-2",
    "focus-visible:outline-focus-ring",
    "disabled:cursor-not-allowed",
    "disabled:opacity-60",
    "motion-safe:transition-colors",
    "motion-safe:duration-200",
  ],
  {
    variants: {
      invalid: {
        true: "border-red-600",
        false: "border-current/25",
      },
    },

    defaultVariants: {
      invalid: false,
    },
  },
);

export const businessInquiryFormTextareaVariants = cva(["min-h-36 resize-y"]);

export const businessInquiryFormErrorVariants = cva([
  "text-sm leading-relaxed text-red-700",
]);

export const businessInquiryFormHintVariants = cva([
  "text-xs leading-relaxed text-current/80",
]);

export const businessInquiryFormCounterVariants = cva([
  "text-right text-xs tabular-nums",
  "text-current/80",
]);

export const businessInquiryFormStatusVariants = cva(
  ["text-sm font-medium leading-relaxed"],
  {
    variants: {
      status: {
        idle: "",
        submitting: "",
        success: "text-green-700",
        error: "text-red-700",
      },
    },

    defaultVariants: {
      status: "idle",
    },
  },
);
