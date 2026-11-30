import { cva } from "class-variance-authority";

export const mobileNavigationTriggerVariants = cva([
  "relative inline-flex size-11 shrink-0",
  "items-center justify-center",
  "rounded-full border border-border/70",
  "bg-surface/90 text-foreground",
  "backdrop-blur-md",
  "cursor-pointer",
  "transition-[background-color,border-color] duration-200",
  "hover:border-primary hover:bg-surface",
  "focus-visible:outline-2",
  "focus-visible:outline-offset-2",
  "focus-visible:outline-focus-ring",
  "motion-reduce:transition-none",
]);

export const mobileNavigationPanelVariants = cva([
  "fixed inset-0 z-110",
  "flex h-dvh w-full flex-col",
  "overflow-hidden overflow-x-hidden",
  "rounded-none border-0",
  "bg-background text-foreground",
  "outline-none",
  "xl:hidden",
  "data-[state=open]:animate-nav-enter",
  "data-[state=closed]:animate-nav-exit",
  "motion-reduce:animate-none",
]);

export const mobileNavigationListVariants = cva([
  "m-0 flex min-w-0 list-none flex-col p-0",
]);

export const mobileNavigationLinkVariants = cva(
  [
    "group flex min-h-18 w-full min-w-0",
    "items-center justify-between gap-4",
    "rounded-sm border-b border-border/60 py-5",
    "text-[clamp(1.25rem,5vw,2rem)]",
    "font-medium leading-tight",
    "transition-colors duration-200",
    "focus-visible:outline-2",
    "focus-visible:outline-offset-2",
    "focus-visible:outline-focus-ring",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: "text-primary underline underline-offset-4",
        false: "text-foreground hover:text-primary",
      },
    },

    defaultVariants: {
      active: false,
    },
  },
);

export const mobileNavigationGroupVariants = cva([
  "min-w-0 border-b border-border/60",
]);

export const mobileNavigationGroupTriggerVariants = cva(
  [
    "group flex min-h-18 w-full min-w-0",
    "cursor-pointer items-center justify-between",
    "gap-4 rounded-sm py-5 text-left",
    "text-[clamp(1.25rem,5vw,2rem)]",
    "font-medium leading-tight",
    "transition-colors duration-200",
    "focus-visible:outline-2",
    "focus-visible:outline-offset-2",
    "focus-visible:outline-focus-ring",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: "text-primary underline underline-offset-4",
        false: "text-foreground hover:text-primary",
      },
    },

    defaultVariants: {
      active: false,
    },
  },
);

export const mobileNavigationGroupContentVariants = cva([
  "min-w-0 overflow-hidden",
]);

export const mobileNavigationChildrenVariants = cva([
  "m-0 flex min-w-0 list-none flex-col",
  "gap-1 pb-5 pl-4",
  "sm:pl-8",
]);

export const mobileNavigationChildLinkVariants = cva(
  [
    "group flex min-h-12 w-full min-w-0",
    "items-center justify-between gap-3",
    "rounded-lg px-3 py-3",
    "text-base leading-snug",
    "transition-colors duration-200",
    "hover:bg-primary-subtle",
    "focus-visible:outline-2",
    "focus-visible:-outline-offset-2",
    "focus-visible:outline-focus-ring",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      active: {
        true: [
          "bg-primary-subtle",
          "font-semibold text-primary-hover",
          "underline underline-offset-4",
        ],

        false: "font-medium text-foreground",
      },

      placement: {
        default: "",
        featured: "font-semibold",
        secondary: "mt-2 border-t border-border/60",
      },
    },

    defaultVariants: {
      active: false,
      placement: "default",
    },
  },
);

export const mobileNavigationIndexVariants = cva([
  "shrink-0 text-xs font-normal",
  "tabular-nums text-foreground-muted",
]);

export const mobileNavigationArrowVariants = cva([
  "size-5 shrink-0",
  "transition-transform duration-200",
  "group-hover:translate-x-0.5",
  "motion-reduce:transition-none",
  "motion-reduce:transform-none",
]);
