import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  footerGroups,
  footerLegalPages,
} from "@/components/navigation/Footer/footer.config";

import { locales } from "@/i18n/config";

import { loadContentRegistry } from "@/lib/content/content-loader";

type FooterMessages = {
  groups: Record<string, string>;
  links: Record<string, string>;
};

const pages = footerGroups.flatMap((group) => [...group.pages]);

function readFooterMessages(locale: (typeof locales)[number]): FooterMessages {
  const path = resolve(process.cwd(), "src/dictionaries", `${locale}.json`);

  const dictionary = JSON.parse(readFileSync(path, "utf8")) as {
    Footer: FooterMessages;
  };

  return dictionary.Footer;
}

describe("Footer navigation configuration", () => {
  it("uses unique group identifiers", () => {
    const ids = footerGroups.map((group) => group.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("does not configure empty groups", () => {
    for (const group of footerGroups) {
      expect(group.pages.length).toBeGreaterThan(0);
    }
  });

  it("uses unique destination identifiers", () => {
    const ids = [...pages, ...footerLegalPages].map((page) => page.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("references existing content destinations", () => {
    const pageIds = new Set(
      loadContentRegistry()
        .filter((entry) => entry.kind === "page")
        .map((entry) => entry.data.id),
    );

    for (const page of pages) {
      expect(
        pageIds.has(page.id),
        `Unknown footer destination: ${page.id}`,
      ).toBe(true);
    }
  });

  it.each(locales)("provides valid group translations in %s", (locale) => {
    const messages = readFooterMessages(locale);

    for (const group of footerGroups) {
      const label = messages.groups[group.translationKey];

      expect(
        typeof label,
        `Missing Footer.groups.${group.translationKey} in ${locale}`,
      ).toBe("string");

      expect(label?.trim()).toBeTruthy();
    }
  });

  it.each(locales)(
    "provides valid destination translations in %s",
    (locale) => {
      const messages = readFooterMessages(locale);

      for (const page of [...pages, ...footerLegalPages]) {
        const label = messages.links[page.translationKey];

        expect(
          typeof label,
          `Missing Footer.links.${page.translationKey} in ${locale}`,
        ).toBe("string");

        expect(label?.trim()).toBeTruthy();
      }
    },
  );
});
