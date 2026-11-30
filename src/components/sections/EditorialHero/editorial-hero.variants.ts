import { cva } from "class-variance-authority";

export const editorialHeroVariants = cva(["relative isolate min-w-0"]);

export const editorialHeroLayoutVariants = cva(
  [
    "grid min-w-0 grid-cols-1",
    "items-start gap-8",
    "md:gap-12",
    "lg:gap-16",
    "xl:gap-20",
  ],
  {
    variants: {
      layout: {
        balanced: "lg:grid-cols-2",

        "text-dominant": "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]",
      },

      imagePosition: {
        left: "",
        right: "",
      },
    },

    compoundVariants: [
      {
        layout: "text-dominant",
        imagePosition: "left",
        className: "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]",
      },
    ],

    defaultVariants: {
      layout: "text-dominant",
      imagePosition: "right",
    },
  },
);

export const editorialHeroContentVariants = cva(
  ["relative min-w-0", "flex flex-col items-start", "gap-6 md:gap-8"],
  {
    variants: {
      imagePosition: {
        left: "lg:col-start-2 lg:row-start-1",
        right: "lg:col-start-1 lg:row-start-1",
      },
    },

    defaultVariants: {
      imagePosition: "right",
    },
  },
);

export const editorialHeroHeadingVariants = cva([
  "flex min-w-0 flex-col",
  "gap-4 md:gap-6",
]);

export const editorialHeroEyebrowVariants = cva([
  "inline-flex min-w-0 items-center gap-3",
  "uppercase tracking-[0.16em]",
  "wrap-break-word",
]);

export const editorialHeroEyebrowMarkerVariants = cva([
  "h-px w-7 shrink-0",
  "bg-current",
  "md:w-10",
]);

export const editorialHeroTitleVariants = cva([
  "max-w-3xl min-w-0",
  "text-balance wrap-break-word",
]);

export const editorialHeroDescriptionVariants = cva([
  "max-w-xl min-w-0",
  "text-pretty wrap-break-word",
]);

export const editorialHeroCtaVariants = cva([
  "min-h-12 max-w-full",
  "whitespace-normal",
  "self-start",
]);

export const editorialHeroMediaVariants = cva(
  [
    "relative min-w-0",
    "overflow-hidden",
    "rounded-2xl md:rounded-3xl",
    "bg-surface-muted",
  ],
  {
    variants: {
      imagePosition: {
        left: "lg:col-start-1 lg:row-start-1",
        right: "lg:col-start-2 lg:row-start-1",
      },

      imageRatio: {
        portrait: ["aspect-4/3", "lg:aspect-3/4"],

        square: "aspect-square",
      },
    },

    defaultVariants: {
      imagePosition: "right",
      imageRatio: "portrait",
    },
  },
);

export const editorialHeroImageVariants = cva(["size-full object-cover"]);
