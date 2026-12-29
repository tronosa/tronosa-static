import { cva } from "class-variance-authority";

import { eyebrowVariants } from "@/components/ui/Typography/eyebrow.variants";

export const footerSocialVariants = cva([
  "flex w-full min-w-0 flex-col items-start gap-3",
  "lg:w-auto lg:min-w-40 lg:justify-self-end",
]);

export const footerSocialHeadingVariants = eyebrowVariants;

export const footerSocialListVariants = cva([
  "flex flex-wrap items-center gap-x-6 gap-y-1",
  "lg:flex-col lg:items-start lg:gap-1",
]);

export const footerSocialArrowVariants = cva([
  "size-3.5 shrink-0",
  "transition-transform duration-200",
  "group-hover:translate-x-0.5",
  "group-hover:-translate-y-0.5",
  "motion-reduce:transition-none",
]);
