import { cva } from "class-variance-authority";

import { eyebrowVariants } from "@/components/ui/Typography/eyebrow.variants";

export const compositionVariants = cva(["isolate"]);

export const compositionHeaderVariants = cva([
  "mb-8 flex flex-col items-start gap-4",
  "border-b border-current/15 pb-8",
  "md:mb-12 md:pb-10",
]);

export const compositionEyebrowVariants = eyebrowVariants;

export const compositionTitleVariants = cva(["max-w-3xl text-balance"]);

export const compositionLayoutVariants = cva(
  ["grid grid-cols-1 items-stretch gap-8", "lg:grid-cols-12 lg:gap-x-12"],
  {
    variants: {
      hasBelowImageParagraphs: {
        true: ["lg:grid-rows-[auto_1fr]", "lg:gap-y-6"],
        false: "lg:gap-y-12",
      },
    },
    defaultVariants: {
      hasBelowImageParagraphs: false,
    },
  },
);

export const compositionPrimaryVariants = cva(["min-w-0 lg:col-span-7"]);

export const compositionPrimaryImageVariants = cva([
  "relative aspect-4/3",
  "overflow-hidden rounded-2xl md:rounded-3xl",
  "sm:aspect-video",
  "lg:aspect-5/4",
]);

export const compositionCaptionVariants = cva(["mt-4 opacity-80"]);

export const compositionContentVariants = cva(
  ["flex min-w-0 flex-col justify-center gap-6", "lg:col-span-5 lg:px-4"],
  {
    variants: {
      hasBelowImageParagraphs: {
        true: [
          "lg:col-start-8 lg:row-start-1 lg:row-span-2",
          "lg:justify-start",
        ],
        false: "",
      },
    },
    defaultVariants: {
      hasBelowImageParagraphs: false,
    },
  },
);

export const compositionDecorationVariants = cva(["w-20 opacity-60 md:w-28"]);

export const compositionParagraphsVariants = cva(["flex flex-col gap-4"]);

export const compositionBelowImageParagraphsVariants = cva([
  "flex min-w-0 flex-col gap-4 self-start",
  "lg:col-span-7 lg:col-start-1 lg:row-start-2",
  "text-pretty",
]);

export const compositionSecondaryVariants = cva([
  "relative aspect-video",
  "overflow-hidden rounded-2xl md:rounded-3xl",
]);

export const compositionStatementLayoutVariants = cva([
  "relative mt-8 overflow-hidden",
  "rounded-2xl md:rounded-3xl",
  "bg-brand-forest text-brand-ivory",
  "p-6 md:mt-12 md:p-10 lg:p-14",
]);

export const compositionStatementDecorationVariants = cva([
  "pointer-events-none absolute",
  "-right-20 -bottom-36",
  "w-80 opacity-15 md:w-md",
]);

export const compositionStatementContentVariants = cva([
  "relative z-10 flex max-w-3xl flex-col gap-5",
]);

export const compositionStatementMarkerVariants = cva([
  "h-0.5 w-10 bg-brand-ivory/80",
]);

export const compositionStatementVariants = cva(["text-pretty"]);
