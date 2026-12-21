import { eyebrowVariants } from "@/components/ui/Typography/eyebrow.variants";

import { cva } from "class-variance-authority";

export const editorialStatementVariants = cva("min-w-0", {
  variants: {
    layout: {
      columns: ["flex flex-col", "gap-8 md:gap-12"],

      split: [
        "grid items-start gap-6",
        "border-y border-current/15",
        "py-8 md:py-12 lg:py-16",
        "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]",
        "lg:gap-16 xl:gap-24",
      ],

      panel: [
        "flex flex-col items-center",
        "gap-5 md:gap-6",
        "rounded-2xl md:rounded-3xl",
        "bg-surface-muted",
        "px-6 py-10 md:px-12 md:py-16",
        "lg:px-20 lg:py-20",
      ],

      statement: [
        "flex flex-col items-center",
        "gap-5 md:gap-6",
        "rounded-2xl md:rounded-3xl",
        "bg-primary text-primary-foreground",
        "px-6 py-10 md:px-12 md:py-16",
        "lg:px-20 lg:py-20",
      ],
    },
  },
});

export const editorialStatementHeaderVariants = cva([
  "flex min-w-0 flex-col",
  "gap-4 md:gap-5",
]);

export const editorialStatementEyebrowVariants = eyebrowVariants;

export const editorialStatementTitleVariants = cva(["max-w-4xl text-balance"]);

export const editorialStatementDescriptionVariants = cva([
  "max-w-3xl text-pretty",
]);

export const editorialStatementGridVariants = cva(
  [
    "grid min-w-0 list-none",
    "grid-cols-1 gap-8",
    "md:grid-cols-2 md:gap-10",
    "lg:gap-12",
  ],
  {
    variants: {
      columns: {
        2: "lg:grid-cols-2",
        3: "lg:grid-cols-3",
        4: "lg:grid-cols-4",
      },
    },
  },
);

export const editorialStatementItemVariants = cva([
  "flex min-w-0 flex-col",
  "gap-4 md:gap-5",
  "border-t border-current/20",
  "pt-6 md:pt-8",
]);

export const editorialStatementNumberVariants = cva([
  "text-sm font-medium tabular-nums",
]);

export const editorialStatementItemTitleVariants = cva(["text-balance"]);

export const editorialStatementItemDescriptionVariants = cva(["text-pretty"]);
