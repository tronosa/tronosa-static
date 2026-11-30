import { cva } from "class-variance-authority";

export const desktopNavigationRootVariants = cva(["relative min-w-0"]);

export const desktopNavigationListVariants = cva([
  "m-0 flex list-none items-center",
  "gap-1 p-0 2xl:gap-2",
]);

export const desktopNavigationLinkVariants = cva(
  [
    "group relative inline-flex min-h-11",
    "shrink-0 items-center justify-center gap-1.5",
    "whitespace-nowrap rounded-full px-3",
    "text-sm font-medium",
    "transition-colors duration-200",
    "focus-visible:outline-2",
    "focus-visible:outline-offset-2",
    "focus-visible:outline-(--nav-fg)",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: "text-(--nav-fg) underline underline-offset-4",
        false: "text-(--nav-fg) hover:text-(--nav-hover)",
      },

      emphasis: {
        default: "",

        primary: [
          "bg-primary text-primary-foreground",
          "hover:bg-primary/90",
          "hover:text-primary-foreground",
          "px-5",
        ],
      },
    },

    defaultVariants: {
      active: false,
      emphasis: "default",
    },
  },
);

export const desktopNavigationTriggerVariants = cva(
  [
    "group inline-flex min-h-11",
    "shrink-0 items-center justify-center gap-1.5",
    "cursor-pointer whitespace-nowrap",
    "rounded-full px-3",
    "text-sm font-medium",
    "text-(--nav-fg)",
    "transition-colors duration-200",
    "hover:text-(--nav-hover)",
    "data-[state=open]:text-(--nav-hover)",
    "focus-visible:outline-2",
    "focus-visible:outline-offset-2",
    "focus-visible:outline-(--nav-fg)",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: "underline underline-offset-4",
        false: "",
      },
    },

    defaultVariants: {
      active: false,
    },
  },
);

export const desktopNavigationChevronVariants = cva([
  "size-3.5 shrink-0",
  "transition-transform duration-200",
  "group-data-[state=open]:rotate-180",
  "motion-reduce:transition-none",
]);

export const desktopNavigationViewportPositionVariants = cva([
  "tronosa-navigation-viewport-position",
  "absolute left-0 top-full z-50",
  "w-max pt-4",
]);
export const desktopNavigationViewportVariants = cva([
  "tronosa-navigation-viewport",
  "relative isolate",
  "overflow-hidden rounded-2xl",
  "border border-border/80",
  "bg-background text-foreground",
  "shadow-[0_20px_60px_-20px_rgba(0,0,0,0.25)]",
]);

export const desktopNavigationContentVariants = cva([
  "tronosa-navigation-content",
  "absolute left-0 top-0",
  "w-max max-w-[calc(100vw-3rem)]",
]);

export const desktopNavigationPanelVariants = cva(
  ["max-h-[min(70dvh,40rem)]", "overflow-y-auto overscroll-contain", "p-3"],
  {
    variants: {
      featured: {
        true: "w-[42rem]",
        false: "w-[24rem]",
      },
    },

    defaultVariants: {
      featured: false,
    },
  },
);

export const desktopNavigationPanelLayoutVariants = cva(
  ["grid min-w-0 gap-3"],
  {
    variants: {
      featured: {
        true: "grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]",
        false: "grid-cols-1",
      },
    },

    defaultVariants: {
      featured: false,
    },
  },
);

export const desktopNavigationPanelLinkVariants = cva(
  [
    "group flex min-h-14 min-w-0 items-center",
    "gap-3 rounded-xl px-3 py-3",
    "text-left text-foreground",
    "transition-colors duration-200",
    "hover:bg-primary-subtle",
    "focus-visible:bg-primary-subtle",
    "focus-visible:outline-2",
    "focus-visible:-outline-offset-2",
    "focus-visible:outline-focus-ring",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: "bg-primary-subtle font-bold",
        false: "",
      },
    },

    defaultVariants: {
      active: false,
    },
  },
);

export const desktopNavigationIconVariants = cva(
  [
    "flex size-11 shrink-0",
    "items-center justify-center rounded-xl",
    "transition-colors duration-200",
    "group-hover:bg-primary",
    "group-hover:text-primary-foreground",
    "group-focus-visible:bg-primary",
    "group-focus-visible:text-primary-foreground",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: "bg-primary text-primary-foreground",
        false: "bg-surface-muted text-brand-forest",
      },
    },

    defaultVariants: {
      active: false,
    },
  },
);

export const desktopNavigationFeaturedVariants = cva([
  "group relative flex min-w-0 flex-col",
  "justify-between gap-8",
  "overflow-hidden rounded-xl p-6",
  "bg-primary text-primary-foreground",
  "transition-colors duration-200",
  "hover:bg-primary/95",
  "focus-visible:outline-2",
  "focus-visible:-outline-offset-4",
  "focus-visible:outline-primary-foreground",
  "motion-reduce:transition-none",
]);

export const desktopNavigationSecondaryVariants = cva([
  "mt-3 flex flex-col gap-1",
  "border-t border-border/70 pt-3",
]);
