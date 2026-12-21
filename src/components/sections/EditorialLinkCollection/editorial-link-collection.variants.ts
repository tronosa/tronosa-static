import { eyebrowVariants } from "@/components/ui/Typography/eyebrow.variants";

import { cva } from "class-variance-authority";

export const editorialLinkCollectionVariants = cva(["relative min-w-0"]);

export const editorialLinkCollectionLayoutVariants = cva([
  "flex min-w-0 flex-col",
  "gap-10 md:gap-14 lg:gap-16",
]);

export const editorialLinkCollectionHeaderVariants = cva([
  "flex min-w-0 max-w-4xl flex-col",
  "gap-4 md:gap-5",
]);

export const editorialLinkCollectionEyebrowVariants = eyebrowVariants;

export const editorialLinkCollectionTitleVariants = cva([
  "text-balance wrap-break-word",
]);

export const editorialLinkCollectionDescriptionVariants = cva([
  "max-w-2xl",
  "text-pretty wrap-break-word",
]);

export const editorialLinkCollectionGridVariants = cva(
  [
    "grid min-w-0 grid-cols-1 list-none",
    "items-stretch",
    "gap-x-8 gap-y-10",
    "lg:gap-y-16",
  ],
  {
    variants: {
      columns: {
        1: "",
        2: "md:grid-cols-2",
        3: "md:grid-cols-2 lg:grid-cols-3 xl:gap-x-10",
      },
    },
    defaultVariants: {
      columns: 2,
    },
  },
);

export const editorialLinkCollectionItemVariants = cva([
  "flex h-full min-w-0 flex-col",
]);

export const editorialLinkCollectionCardVariants = cva(
  [
    "relative flex h-full min-w-0 flex-col",
    "gap-5 md:gap-6",
    "border-b border-border",
    "pb-6 md:pb-8",
  ],
  {
    variants: {
      interactive: {
        true: [
          "group/editorial-link",
          "cursor-pointer",
          "focus-visible:outline-2",
          "focus-visible:outline-offset-8",
          "focus-visible:outline-focus-ring",
        ],

        false: "",
      },
    },

    defaultVariants: {
      interactive: false,
    },
  },
);

export const editorialLinkCollectionMediaVariants = cva([
  "relative isolate min-w-0",
  "aspect-4/3",
  "overflow-hidden",
  "rounded-2xl md:rounded-3xl",
  "bg-surface-muted",
]);

export const editorialLinkCollectionImageVariants = cva(
  ["size-full object-cover"],
  {
    variants: {
      interactive: {
        true: [
          "motion-safe:transition-transform",
          "motion-safe:duration-700",
          "motion-safe:ease-out",
          "motion-safe:group-hover/editorial-link:scale-[1.04]",
          "motion-safe:group-focus-visible/editorial-link:scale-[1.04]",
        ],

        false: "",
      },
    },

    defaultVariants: {
      interactive: false,
    },
  },
);

export const editorialLinkCollectionBodyVariants = cva([
  "flex min-w-0 flex-1 flex-col",
  "gap-3 md:gap-4",
]);

export const editorialLinkCollectionNumberVariants = cva([
  "tabular-nums",
  "tracking-[0.12em]",
]);

export const editorialLinkCollectionHeadingVariants = cva([
  "flex min-w-0 items-start",
  "justify-between gap-4",
]);

export const editorialLinkCollectionCardTitleVariants = cva([
  "min-w-0",
  "text-balance wrap-break-word",
]);

export const editorialLinkCollectionCardDescriptionVariants = cva([
  "max-w-xl min-w-0",
  "text-pretty wrap-break-word",
]);

export const editorialLinkCollectionArrowVariants = cva([
  "inline-flex shrink-0",
  "size-11 md:size-12",
  "items-center justify-center",
  "rounded-full border border-current",
  "text-foreground",

  "group-hover/editorial-link:bg-primary",
  "group-hover/editorial-link:text-primary-foreground",
  "group-hover/editorial-link:border-primary",

  "group-focus-visible/editorial-link:bg-primary",
  "group-focus-visible/editorial-link:text-primary-foreground",
  "group-focus-visible/editorial-link:border-primary",

  "motion-safe:transition-colors",
  "motion-safe:duration-300",
  "motion-safe:ease-out",
]);

export const editorialLinkCollectionArrowIconVariants = cva([
  "size-5 shrink-0",
]);
