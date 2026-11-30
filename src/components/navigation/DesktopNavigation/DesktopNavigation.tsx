import { getLocale, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/config";

import { LanguageSwitcher } from "../LanguageSwitcher";
import { getNavigationItems } from "../navigation.server";

import { DesktopNavigationClient } from "./DesktopNavigationClient";

export async function DesktopNavigation() {
  const [locale, tHeader] = await Promise.all([
    getLocale(),
    getTranslations("Header"),
  ]);

  const items = await getNavigationItems(locale as Locale);

  return (
    <div className="hidden min-w-0 items-center gap-5 xl:flex 2xl:gap-8">
      <DesktopNavigationClient
        items={items}
        ariaLabel={tHeader("navigation.ariaLabel")}
      />

      <LanguageSwitcher />
    </div>
  );
}
