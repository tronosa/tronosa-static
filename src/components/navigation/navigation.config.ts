import type { NavigationItemConfig } from "./navigation.types";

export const navigationItems = [
  {
    kind: "group",
    id: "company",
    translationKey: "company",
    children: [
      {
        id: "our-water",
        translationKey: "ourWater",
        descriptionKey: "ourWater",
        icon: "droplets",
      },
      {
        id: "our-story",
        translationKey: "ourStory",
        descriptionKey: "ourStory",
        icon: "mountain",
      },
      {
        id: "community",
        translationKey: "community",
        descriptionKey: "community",
        icon: "leaf",
      },
    ],
  },
  {
    kind: "link",
    id: "products",
    translationKey: "products",
  },
  {
    kind: "group",
    id: "partners",
    translationKey: "partners",
    children: [
      {
        id: "partners",
        translationKey: "partnersOverview",
        descriptionKey: "partnersOverview",
        placement: "featured",
      },
      {
        id: "horeca",
        translationKey: "horeca",
        descriptionKey: "horeca",
        icon: "utensils",
      },
      {
        id: "private-label",
        translationKey: "privateLabel",
        descriptionKey: "privateLabel",
        icon: "tag",
      },
      {
        id: "corporate-water",
        translationKey: "corporateWater",
        descriptionKey: "corporateWater",
        icon: "building",
      },
      {
        id: "distribution",
        translationKey: "distribution",
        descriptionKey: "distribution",
        icon: "truck",
      },
      {
        id: "contact",
        translationKey: "contact",
        icon: "mail",
        placement: "secondary",
      },
    ],
  },
  {
    kind: "link",
    id: "blog",
    translationKey: "blog",
  },
  {
    kind: "link",
    id: "store-locator",
    translationKey: "storeLocator",
    emphasis: "primary",
  },
] as const satisfies readonly NavigationItemConfig[];

export type NavigationItem = (typeof navigationItems)[number];

export type NavigationItemId = NavigationItem["id"];
