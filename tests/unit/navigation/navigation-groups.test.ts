import { describe, expect, it } from "vitest";

import {
  getCurrentNavigationLink,
  getNavigationLinks,
  isNavigationItemActive,
} from "@/components/navigation/navigation-current";

import type {
  ResolvedNavigationItem,
  ResolvedNavigationLink,
} from "@/components/navigation/navigation.types";

function createLink(
  id: string,
  href: string,
  relatedPaths: readonly string[] = [],
): ResolvedNavigationLink {
  return {
    id,
    href,
    label: id,
    relatedPaths,
    placement: "default",
  };
}

const items: readonly ResolvedNavigationItem[] = [
  {
    kind: "group",
    id: "group-a",
    label: "Group A",
    children: [
      createLink("parent", "/parent", [
        "/parent/child",
        "/parent/child/details",
      ]),
      createLink("child", "/parent/child", ["/parent/child/details"]),
      createLink("sibling", "/sibling"),
    ],
  },
  {
    ...createLink("standalone", "/standalone"),
    kind: "link",
    emphasis: "default",
  },
  {
    kind: "group",
    id: "group-b",
    label: "Group B",
    children: [
      {
        ...createLink("featured", "/featured"),
        placement: "featured",
      },
      createLink("regular", "/regular"),
      {
        ...createLink("secondary", "/secondary"),
        placement: "secondary",
      },
    ],
  },
  {
    ...createLink("collection", "/collection", [
      "/collection/entry-a",
      "/collection/entry-b",
    ]),
    kind: "link",
    emphasis: "default",
  },
  {
    ...createLink("action", "/action"),
    kind: "link",
    emphasis: "primary",
  },
];

describe("getNavigationLinks", () => {
  it("flattens groups and direct destinations", () => {
    expect(getNavigationLinks(items).map(({ id }) => id)).toEqual([
      "parent",
      "child",
      "sibling",
      "standalone",
      "featured",
      "regular",
      "secondary",
      "collection",
      "action",
    ]);
  });

  it("preserves the supplied navigation order", () => {
    const reversed = [...items].reverse();

    expect(getNavigationLinks(reversed).map(({ id }) => id)).toEqual([
      "action",
      "collection",
      "featured",
      "regular",
      "secondary",
      "standalone",
      "parent",
      "child",
      "sibling",
    ]);
  });

  it("preserves featured destination placement", () => {
    expect(
      getNavigationLinks(items).find((link) => link.id === "featured"),
    ).toMatchObject({
      placement: "featured",
    });
  });

  it("preserves secondary destination placement", () => {
    expect(
      getNavigationLinks(items).find((link) => link.id === "secondary"),
    ).toMatchObject({
      placement: "secondary",
    });
  });

  it("returns an empty array for empty navigation", () => {
    expect(getNavigationLinks([])).toEqual([]);
  });

  it("handles groups without children", () => {
    expect(
      getNavigationLinks([
        {
          kind: "group",
          id: "empty-group",
          label: "Empty group",
          children: [],
        },
      ]),
    ).toEqual([]);
  });

  it("supports navigation containing only direct links", () => {
    const navigation: readonly ResolvedNavigationItem[] = [
      {
        ...createLink("first", "/first"),
        kind: "link",
        emphasis: "default",
      },
      {
        ...createLink("second", "/second"),
        kind: "link",
        emphasis: "primary",
      },
    ];

    expect(getNavigationLinks(navigation).map(({ id }) => id)).toEqual([
      "first",
      "second",
    ]);
  });

  it("supports navigation containing only groups", () => {
    const navigation: readonly ResolvedNavigationItem[] = [
      {
        kind: "group",
        id: "group",
        label: "Group",
        children: [
          createLink("first", "/first"),
          createLink("second", "/second"),
        ],
      },
    ];

    expect(getNavigationLinks(navigation).map(({ id }) => id)).toEqual([
      "first",
      "second",
    ]);
  });

  it("does not mutate the supplied navigation", () => {
    const original = structuredClone(items);

    getNavigationLinks(items);

    expect(items).toEqual(original);
  });
});

describe("getCurrentNavigationLink", () => {
  describe("Exact matching", () => {
    it.each([
      ["/parent", "parent"],
      ["/parent/child", "child"],
      ["/sibling", "sibling"],
      ["/standalone", "standalone"],
      ["/featured", "featured"],
      ["/regular", "regular"],
      ["/secondary", "secondary"],
      ["/collection", "collection"],
      ["/action", "action"],
    ])("resolves %s to %s", (pathname, expectedId) => {
      expect(getCurrentNavigationLink(pathname, items)?.id).toBe(expectedId);
    });

    it("prioritizes an exact child over a related parent", () => {
      expect(getCurrentNavigationLink("/parent/child", items)?.id).toBe(
        "child",
      );
    });

    it("prioritizes exact matching independently of item order", () => {
      expect(
        getCurrentNavigationLink("/parent/child", [...items].reverse())?.id,
      ).toBe("child");
    });
  });

  describe("Related path matching", () => {
    it.each([
      ["/collection/entry-a", "collection"],
      ["/collection/entry-b", "collection"],
      ["/parent/child/details", "child"],
    ])("resolves related path %s to %s", (pathname, expectedId) => {
      expect(getCurrentNavigationLink(pathname, items)?.id).toBe(expectedId);
    });

    it("prioritizes the most specific related destination", () => {
      expect(getCurrentNavigationLink("/parent/child/details", items)?.id).toBe(
        "child",
      );
    });

    it("preserves specificity when parent and child order changes", () => {
      const navigation: readonly ResolvedNavigationItem[] = [
        {
          kind: "group",
          id: "group",
          label: "Group",
          children: [
            createLink("child", "/parent/child", ["/parent/child/details"]),
            createLink("parent", "/parent", [
              "/parent/child",
              "/parent/child/details",
            ]),
          ],
        },
      ];

      expect(
        getCurrentNavigationLink("/parent/child/details", navigation)?.id,
      ).toBe("child");
    });
  });

  describe("Path normalization", () => {
    it("normalizes trailing slashes on current paths", () => {
      expect(getCurrentNavigationLink("/standalone/", items)?.id).toBe(
        "standalone",
      );
    });

    it("normalizes trailing slashes on destination paths", () => {
      const navigation: readonly ResolvedNavigationItem[] = [
        {
          ...createLink("destination", "/destination/"),
          kind: "link",
          emphasis: "default",
        },
      ];

      expect(getCurrentNavigationLink("/destination", navigation)?.id).toBe(
        "destination",
      );
    });

    it("normalizes trailing slashes on related paths", () => {
      const navigation: readonly ResolvedNavigationItem[] = [
        {
          ...createLink("parent", "/parent", ["/parent/child/"]),
          kind: "link",
          emphasis: "default",
        },
      ];

      expect(getCurrentNavigationLink("/parent/child", navigation)?.id).toBe(
        "parent",
      );
    });
  });

  describe("Navigation changes", () => {
    it("resolves newly added destinations", () => {
      const navigation: readonly ResolvedNavigationItem[] = [
        ...items,
        {
          ...createLink("new-destination", "/new-destination"),
          kind: "link",
          emphasis: "default",
        },
      ];

      expect(getCurrentNavigationLink("/new-destination", navigation)?.id).toBe(
        "new-destination",
      );
    });

    it("does not resolve removed destinations", () => {
      const navigation = items.filter((item) => item.id !== "standalone");

      expect(
        getCurrentNavigationLink("/standalone", navigation),
      ).toBeUndefined();
    });

    it("resolves updated destination paths", () => {
      const navigation: readonly ResolvedNavigationItem[] = [
        {
          ...createLink("destination", "/updated-path"),
          kind: "link",
          emphasis: "default",
        },
      ];

      expect(getCurrentNavigationLink("/updated-path", navigation)?.id).toBe(
        "destination",
      );

      expect(
        getCurrentNavigationLink("/previous-path", navigation),
      ).toBeUndefined();
    });

    it("resolves destinations moved between groups", () => {
      const navigation: readonly ResolvedNavigationItem[] = [
        {
          kind: "group",
          id: "original-group",
          label: "Original group",
          children: [],
        },
        {
          kind: "group",
          id: "new-group",
          label: "New group",
          children: [createLink("destination", "/destination")],
        },
      ];

      const current = getCurrentNavigationLink("/destination", navigation);

      expect(current?.id).toBe("destination");

      expect(
        navigation
          .filter((item) => isNavigationItemActive(item, current?.id))
          .map(({ id }) => id),
      ).toEqual(["new-group"]);
    });
  });

  describe("Unmatched paths", () => {
    it.each([
      "/",
      "",
      "/unknown",
      "/parent-other",
      "/parent/unknown",
      "/collection/unknown",
      "/standalone/unknown",
    ])("does not resolve an unconfigured path: %s", (pathname) => {
      expect(getCurrentNavigationLink(pathname, items)).toBeUndefined();
    });

    it("handles empty navigation", () => {
      expect(getCurrentNavigationLink("/destination", [])).toBeUndefined();
    });

    it("does not mutate the supplied navigation", () => {
      const original = structuredClone(items);

      getCurrentNavigationLink("/parent/child/details", items);

      expect(items).toEqual(original);
    });
  });
});

describe("isNavigationItemActive", () => {
  it.each([
    ["/parent", "group-a"],
    ["/parent/child", "group-a"],
    ["/parent/child/details", "group-a"],
    ["/sibling", "group-a"],
    ["/standalone", "standalone"],
    ["/featured", "group-b"],
    ["/regular", "group-b"],
    ["/secondary", "group-b"],
    ["/collection", "collection"],
    ["/collection/entry-a", "collection"],
    ["/action", "action"],
  ])("activates only the expected item for %s", (pathname, expectedId) => {
    const current = getCurrentNavigationLink(pathname, items);

    const activeItems = items.filter((item) =>
      isNavigationItemActive(item, current?.id),
    );

    expect(activeItems.map(({ id }) => id)).toEqual([expectedId]);
  });

  it("activates a group containing the current destination", () => {
    const group: ResolvedNavigationItem = {
      kind: "group",
      id: "group",
      label: "Group",
      children: [createLink("destination", "/destination")],
    };

    expect(isNavigationItemActive(group, "destination")).toBe(true);
  });

  it("activates a matching direct destination", () => {
    const item: ResolvedNavigationItem = {
      ...createLink("destination", "/destination"),
      kind: "link",
      emphasis: "default",
    };

    expect(isNavigationItemActive(item, "destination")).toBe(true);
  });

  it("does not activate unrelated groups", () => {
    const group: ResolvedNavigationItem = {
      kind: "group",
      id: "group",
      label: "Group",
      children: [createLink("first", "/first")],
    };

    expect(isNavigationItemActive(group, "second")).toBe(false);
  });

  it("does not activate an empty group", () => {
    expect(
      isNavigationItemActive(
        {
          kind: "group",
          id: "empty-group",
          label: "Empty group",
          children: [],
        },
        "destination",
      ),
    ).toBe(false);
  });

  it("does not activate any item for an unknown destination", () => {
    expect(items.some((item) => isNavigationItemActive(item, "unknown"))).toBe(
      false,
    );
  });

  it("does not activate any item without a current destination", () => {
    expect(items.some((item) => isNavigationItemActive(item, undefined))).toBe(
      false,
    );
  });
});
