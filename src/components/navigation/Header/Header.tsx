import { getTranslations } from "next-intl/server";

import { BrandWordmark } from "@/components/ui/BrandWordmark";
import { Container } from "@/components/ui/Container";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

import { DesktopNavigation } from "../DesktopNavigation";
import { MobileNavigation } from "../MobileNavigation";

import { headerInnerVariants, headerVariants } from "./header.variants";

import type { HeaderProps } from "./types";

export async function Header({
  size = "default",
  className,
  ...props
}: HeaderProps) {
  const t = await getTranslations("Header");

  return (
    <header
      {...props}
      data-site-header
      className={cn(headerVariants(), className)}
    >
      <Container size="wide">
        <div className={headerInnerVariants({ size })}>
          <Link
            href="/"
            prefetch={false}
            aria-label={t("brand.homeLabel")}
            className={cn(
              "relative z-10 inline-flex shrink-0 items-center",
              "rounded-sm",
              "text-(--nav-fg)",
              "focus-visible:outline-2",
              "focus-visible:outline-offset-4",
              "focus-visible:outline-(--nav-fg)",
            )}
          >
            <BrandWordmark className="w-26 sm:w-28 lg:w-30 translate-y-1" />
          </Link>

          <DesktopNavigation />
          <MobileNavigation />
        </div>
      </Container>
    </header>
  );
}
