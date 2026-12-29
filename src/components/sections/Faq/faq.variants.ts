import { cva } from "class-variance-authority";

export const faqLayoutVariants = cva([
  "grid gap-8",
  "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]",
  "lg:gap-16",
]);

export const faqAccordionVariants = cva(["flex min-w-0 flex-col gap-3"]);

export const faqItemVariants = cva([
  "overflow-hidden rounded-2xl",
  "border border-brand-forest bg-brand-forest",
  "transition-colors duration-300",
  "motion-reduce:transition-none",
]);

export const faqTriggerVariants = cva([
  "min-h-16 gap-6",
  "px-5 py-5 sm:px-7",
  "text-brand-ivory",
  "text-base font-medium md:text-lg",
  "transition-colors duration-200",
  "data-[state=closed]:hover:bg-brand-forest-deep",
  "focus-visible:-outline-offset-4",
  "focus-visible:outline-focus-ring-inverse",
  "motion-reduce:transition-none",
]);

export const faqIconContainerVariants = cva([
  "inline-flex size-10 shrink-0",
  "items-center justify-center",
  "rounded-full border border-brand-ivory/30",
  "text-brand-ivory",
  "transition-[background-color,border-color,color]",
  "duration-200 ease-out",
  "group-hover/accordion:border-brand-ivory",
  "group-hover/accordion:bg-brand-ivory",
  "group-hover/accordion:text-brand-forest",
  "motion-reduce:transition-none",
]);

export const faqAnswerVariants = cva([
  "px-5 pb-6 sm:px-7",
  "leading-relaxed text-brand-ivory",
  "whitespace-pre-line wrap-break-word",
]);
