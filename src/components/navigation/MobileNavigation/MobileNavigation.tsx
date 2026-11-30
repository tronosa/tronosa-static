import { hasLocale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";

import { LanguageSwitcher } from "../LanguageSwitcher";
import { getNavigationItems } from "../navigation.server";

import { MobileNavigationDialog } from "./MobileNavigationDialog";
import { MobileNavigationContent } from "./MobileNavigationContent";

export async function MobileNavigation() {
  const [locale, tHeader] = await Promise.all([
    getLocale(),
    getTranslations("Header"),
  ]);

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const items = await getNavigationItems(locale);

  return (
    <div className="flex items-center gap-3 xl:hidden">
      <LanguageSwitcher />

      <MobileNavigationDialog
        title={tHeader("mobileMenu.title")}
        openLabel={tHeader("mobileMenu.openLabel")}
        closeLabel={tHeader("mobileMenu.closeLabel")}
      >
        <MobileNavigationContent
          items={items}
          ariaLabel={tHeader("navigation.ariaLabel")}
        />
      </MobileNavigationDialog>
    </div>
  );
}
