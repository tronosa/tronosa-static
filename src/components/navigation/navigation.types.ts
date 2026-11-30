export type NavigationIcon =
  | "droplets"
  | "mountain"
  | "leaf"
  | "utensils"
  | "tag"
  | "building"
  | "truck"
  | "mail";

export type NavigationLinkConfig = {
  id: string;
  translationKey: string;
  descriptionKey?: string;
  icon?: NavigationIcon;
  placement?: "default" | "featured" | "secondary";
};

export type NavigationGroupConfig = {
  kind: "group";
  id: string;
  translationKey: string;
  children: readonly NavigationLinkConfig[];
};

export type NavigationDirectLinkConfig = NavigationLinkConfig & {
  kind: "link";
  emphasis?: "default" | "primary";
};

export type NavigationItemConfig =
  NavigationGroupConfig | NavigationDirectLinkConfig;

export type ResolvedNavigationLink = {
  id: string;
  href: string;
  relatedPaths: readonly string[];
  label: string;
  description?: string;
  icon?: NavigationIcon;
  placement: "default" | "featured" | "secondary";
};

export type ResolvedNavigationGroup = {
  kind: "group";
  id: string;
  label: string;
  children: readonly ResolvedNavigationLink[];
};

export type ResolvedNavigationDirectLink = ResolvedNavigationLink & {
  kind: "link";
  emphasis: "default" | "primary";
};

export type ResolvedNavigationItem =
  ResolvedNavigationGroup | ResolvedNavigationDirectLink;
