import { cva } from "class-variance-authority";

export const headerVariants = cva([
  "relative z-50 w-full",
  "bg-transparent",
  "py-2 md:py-3",

  "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:absolute",
  "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:top-0",
  "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:inset-x-0",

  "[--nav-fg:var(--brand-forest)]",
  "[--nav-hover:var(--secondary)]",

  "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:[--nav-fg:var(--brand-ivory)]",
  "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:[--nav-hover:#ffffff]",
]);

export const headerInnerVariants = cva(
  [
    "flex w-full items-center justify-between gap-6",
    "px-4 lg:px-6",
    "rounded-full",

    "border border-white/20",
    "bg-white/12",

    "[body:has([data-home-page])_&]:bg-white/6",
    "[body:has([data-home-page])_&]:border-white/15",

    "lg:[body:has([data-article-hero])_&]:bg-white/6",

    "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:backdrop-blur-sm",
    "[body:has([data-video-hero],[data-image-hero],[data-article-hero])_&]:backdrop-saturate-100",

    "shadow-[0_8px_32px_rgba(23,63,53,0.06)]",
    "[body:has([data-home-page])_&]:shadow-none",

    "transition-[background-color,box-shadow]",
    "duration-300 ease-in-out",
    "motion-reduce:transition-none",
  ],
  {
    variants: {
      size: {
        default: "h-14 md:h-16",
        compact: "h-14",
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
);
