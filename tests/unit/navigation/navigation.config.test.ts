import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { navigationItems } from "@/components/navigation/navigation.config";

import type { NavigationItemConfig } from "@/components/navigation/navigation.types";

import { locales } from "@/i18n/config";

import { loadContentRegistry } from "@/lib/content/content-loader";

const items: readonly NavigationItemConfig[] = navigationItems;

const entries = loadContentRegistry();

const links = items.flatMap((item) =>
  item.kind === "group" ? [...item.children] : [item],
);

const groups = items.filter((item) => item.kind === "group");

const translationKeys = new Set([
  ...items.map((item) => item.translationKey),
  ...links.map((link) => link.translationKey),
  ...links.flatMap((link) =>
    link.descriptionKey ? [`${link.descriptionKey}Description`] : [],
  ),
]);

function readNavigationMessages(
  locale: (typeof locales)[number],
): Record<string, string> {
  const path = resolve(process.cwd(), "src/dictionaries", `${locale}.json`);

  const dictionary = JSON.parse(readFileSync(path, "utf8")) as {
    Navigation: Record<string, string>;
  };

  return dictionary.Navigation;
}

describe("Navigation configuration", () => {
  it("uses unique top-level identifiers", () => {
    const ids = items.map((item) => item.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses unique destination identifiers", () => {
    const ids = links.map((link) => link.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses valid identifiers", () => {
    for (const item of [...items, ...links]) {
      expect(item.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it("does not configure empty navigation groups", () => {
    for (const group of groups) {
      expect(
        group.children.length,
        `Empty navigation group: ${group.id}`,
      ).toBeGreaterThan(0);
    }
  });

  it("does not configure multiple featured links in one group", () => {
    for (const group of groups) {
      const featured = group.children.filter(
        (child) => child.placement === "featured",
      );

      expect(
        featured.length,
        `Multiple featured links in ${group.id}`,
      ).toBeLessThanOrEqual(1);
    }
  });

  it("provides descriptions for featured destinations", () => {
    for (const link of links) {
      if (link.placement === "featured") {
        expect(
          link.descriptionKey?.trim(),
          `Missing description for ${link.id}`,
        ).toBeTruthy();
      }
    }
  });

  it("references existing content destinations", () => {
    const pageIds = new Set(
      entries
        .filter((entry) => entry.kind === "page")
        .map((entry) => entry.data.id),
    );

    for (const link of links) {
      expect(
        pageIds.has(link.id),
        `Unknown navigation destination: ${link.id}`,
      ).toBe(true);
    }
  });

  it.each(locales)("provides valid navigation translations in %s", (locale) => {
    const messages = readNavigationMessages(locale);

    for (const key of translationKeys) {
      const value = messages[key];

      expect(typeof value, `Missing Navigation.${key} in ${locale}`).toBe(
        "string",
      );

      expect(
        value?.trim(),
        `Empty Navigation.${key} in ${locale}`,
      ).toBeTruthy();
    }
  });

  it.each(locales)(
    "uses consistent navigation dictionary keys in %s",
    (locale) => {
      const reference = readNavigationMessages(locales[0]);

      const messages = readNavigationMessages(locale);

      expect(Object.keys(messages).sort()).toEqual(
        Object.keys(reference).sort(),
      );
    },
  );
});
