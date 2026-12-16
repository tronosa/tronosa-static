import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/cn";

type BrandWordmarkProps = ComponentPropsWithoutRef<"span">;

export function BrandWordmark({ className, ...props }: BrandWordmarkProps) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn(
        "pointer-events-none block select-none",
        "aspect-548/138",
        "bg-current",
        "mask-[url('/brand/tronosa-wordmark.svg')]",
        "mask-alpha",
        "mask-contain",
        "mask-center",
        "mask-no-repeat",
        className,
      )}
    />
  );
}
