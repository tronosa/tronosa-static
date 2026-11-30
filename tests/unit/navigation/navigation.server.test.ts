import { beforeEach, describe, expect, it, vi } from "vitest";

import { standardPageSchema } from "@/content/schemas/page.schema";

import type { Locale } from "@/i18n/config";

import type { ContentEntry, PageEntry } from "@/lib/content/registry";

const { getPublishedContentMock, getTranslationsMock } = vi.hoisted(() => ({
  getPublishedContentMock: vi.fn<() => ContentEntry[]>(),
  getTranslationsMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("next-intl/server", () => ({
  getTranslations: getTranslationsMock,
}));

vi.mock("@/lib/content/registry", () => ({
  getPublishedContent: getPublishedContentMock,
}));

vi.mock("@/components/navigation/navigation.config", () => ({
  navigationItems: [
    {
      kind: "group",
      id: "company",
      translationKey: "company",
      children: [
        {
          id: "test-parent",
          translationKey: "parent",
          descriptionKey: "parent",
          icon: "droplets",
        },
        {
          id: "test-child",
          translationKey: "child",
          placement: "featured",
        },
        {
          id: "missing-page",
          translationKey: "missing",
        },
      ],
    },
    {
      kind: "link",
      id: "home",
      translationKey: "home",
    },
    {
      kind: "link",
      id: "store-locator",
      translationKey: "storeLocator",
      emphasis: "primary",
    },
    {
      kind: "group",
      id: "empty-group",
      translationKey: "empty",
      children: [
        {
          id: "unavailable-page",
          translationKey: "unavailable",
        },
      ],
    },
  ],
}));

import { getNavigationItems } from "@/components/navigation/navigation.server";

function createPage(locale: Locale, id: string, slug: string): PageEntry {
  return {
    kind: "page",
    locale,
    data: standardPageSchema.parse({
      id,
      slug,
      status: "published",
      seo: {
        title: "Test page",
        description: "Test description.",
      },
      content: {
        sections: [],
      },
    }),
  };
}

describe("getNavigationItems", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    getPublishedContentMock.mockReturnValue([]);

    getTranslationsMock.mockImplementation(
      async ({ locale }: { locale: Locale }) =>
        (key: string) =>
          `${locale}:${key}`,
    );
  });

  it("resolves navigation entries in configuration order", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "store-locator", "where-to-buy"),
      createPage("en", "test-child", "test-parent/child"),
      createPage("en", "home", ""),
      createPage("en", "test-parent", "test-parent"),
    ]);

    const items = await getNavigationItems("en");

    expect(items.map(({ id }) => id)).toEqual([
      "company",
      "home",
      "store-locator",
    ]);
  });

  it("resolves group children in configuration order", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "test-child", "test-parent/child"),
      createPage("en", "test-parent", "test-parent"),
    ]);

    const items = await getNavigationItems("en");

    expect(items).toHaveLength(1);

    const group = items[0];

    expect(group?.kind).toBe("group");

    if (group?.kind !== "group") {
      throw new Error("Expected navigation group.");
    }

    expect(group.children.map(({ id }) => id)).toEqual([
      "test-parent",
      "test-child",
    ]);
  });

  it("resolves localized labels and descriptions", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "test-parent", "test-parent"),
    ]);

    expect(await getNavigationItems("en")).toEqual([
      {
        kind: "group",
        id: "company",
        label: "en:company",
        children: [
          {
            id: "test-parent",
            href: "/test-parent",
            relatedPaths: [],
            label: "en:parent",
            description: "en:parentDescription",
            icon: "droplets",
            placement: "default",
          },
        ],
      },
    ]);

    expect(getTranslationsMock).toHaveBeenCalledWith({
      locale: "en",
      namespace: "Navigation",
    });
  });

  it.each(["sr-Cyrl", "sr-Latn", "en"] as const)(
    "resolves navigation for locale %s",
    async (locale) => {
      getPublishedContentMock.mockReturnValue([
        createPage(locale, "test-parent", "localized-parent"),
      ]);

      const items = await getNavigationItems(locale);

      expect(items[0]).toMatchObject({
        kind: "group",
        label: `${locale}:company`,
        children: [
          {
            href: "/localized-parent",
            label: `${locale}:parent`,
          },
        ],
      });
    },
  );

  it("excludes destinations from other locales", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("sr-Latn", "test-parent", "test-parent"),
      createPage("sr-Cyrl", "store-locator", "gde-kupiti"),
    ]);

    expect(await getNavigationItems("en")).toEqual([]);
  });

  it("excludes missing navigation destinations", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "test-parent", "test-parent"),
    ]);

    const items = await getNavigationItems("en");

    expect(items).toHaveLength(1);

    expect(items[0]).toMatchObject({
      children: [
        {
          id: "test-parent",
        },
      ],
    });

    const group = items[0];

    if (group?.kind !== "group") {
      throw new Error("Expected navigation group.");
    }

    expect(group.children).toHaveLength(1);
  });

  it("removes groups without available destinations", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "store-locator", "where-to-buy"),
    ]);

    expect(await getNavigationItems("en")).toEqual([
      {
        kind: "link",
        id: "store-locator",
        href: "/where-to-buy",
        label: "en:storeLocator",
        relatedPaths: [],
        placement: "default",
        emphasis: "primary",
      },
    ]);
  });

  it("preserves configured link placement", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "test-child", "test-parent/child"),
    ]);

    const items = await getNavigationItems("en");

    expect(items[0]).toMatchObject({
      children: [
        {
          id: "test-child",
          placement: "featured",
        },
      ],
    });
  });

  it("collects descendant paths for parent destinations", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "test-parent", "test-parent"),
      createPage("en", "test-child", "test-parent/child"),
      createPage("en", "nested", "test-parent/child/nested"),
      createPage("en", "unrelated", "test-parent-other"),
      createPage("sr-Latn", "foreign", "test-parent/foreign"),
    ]);

    const items = await getNavigationItems("en");

    expect(items[0]).toMatchObject({
      children: [
        {
          id: "test-parent",
          relatedPaths: ["/test-parent/child", "/test-parent/child/nested"],
        },
        {
          id: "test-child",
          relatedPaths: ["/test-parent/child/nested"],
        },
      ],
    });
  });

  it("does not assign descendant paths to the home destination", async () => {
    getPublishedContentMock.mockReturnValue([
      createPage("en", "home", ""),
      createPage("en", "unrelated", "unrelated"),
    ]);

    const items = await getNavigationItems("en");

    expect(items).toEqual([
      {
        kind: "link",
        id: "home",
        href: "/",
        label: "en:home",
        relatedPaths: [],
        placement: "default",
        emphasis: "default",
      },
    ]);
  });

  it("omits optional properties when they are not configured", async () => {
    getPublishedContentMock.mockReturnValue([createPage("en", "home", "")]);

    const items = await getNavigationItems("en");

    expect(items[0]).not.toHaveProperty("description");
    expect(items[0]).not.toHaveProperty("icon");
  });

  it("returns an empty navigation when no destinations are available", async () => {
    expect(await getNavigationItems("en")).toEqual([]);
  });
});
