import { cva } from "class-variance-authority";

export const contentSectionVariants = cva(["relative"]);

export const contentSectionContainerVariants = cva("mx-auto w-full", {
  variants: {
    width: {
      narrow: "max-w-2xl",
      medium: "max-w-4xl",
      wide: "max-w-5xl",
    },
  },

  defaultVariants: {
    width: "narrow",
  },
});

export const contentSectionBodyVariants = cva(["space-y-6", "wrap-break-word"]);

export const contentSectionGridVariants = cva([
  "grid w-full grid-cols-1 items-start",
  "gap-y-10",
  "md:grid-cols-2 md:gap-x-12 md:gap-y-12",
  "lg:gap-x-20 lg:gap-y-16",
]);

export const contentSectionCardVariants = cva([
  "min-w-0",
  "border-t border-brand-bronze/40",
  "pt-6 md:pt-8",
]);

export const contentSectionCardBodyVariants = cva([
  "space-y-5",
  "wrap-break-word",
  "[&_h2]:text-balance",
]);

export const contentSectionDocumentVariants = cva([
  "mt-6 flex flex-wrap items-center",
]);
