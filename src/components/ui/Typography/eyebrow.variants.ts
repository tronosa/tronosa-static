import { cva } from "class-variance-authority";

export const eyebrowVariants = cva(
  ["text-xs font-semibold uppercase", "tracking-[0.18em]", "md:text-sm"],
  {
    variants: {
      tone: {
        default: "text-foreground-bronze",
        inverse: "text-brand-bronze-light",
        strong: "text-[#68482f]",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  },
);
