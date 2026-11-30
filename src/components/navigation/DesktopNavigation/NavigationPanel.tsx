"use client";

import * as NavigationMenu from "@radix-ui/react-navigation-menu";

import { IntentLink } from "../IntentLink";

import { getNavigationCurrent } from "../navigation-current";

import type {
  ResolvedNavigationGroup,
  ResolvedNavigationLink,
} from "../navigation.types";

import { NavigationIcon } from "./NavigationIcon";

import {
  desktopNavigationPanelVariants,
  desktopNavigationPanelLayoutVariants,
  desktopNavigationPanelLinkVariants,
  desktopNavigationIconVariants,
  desktopNavigationFeaturedVariants,
  desktopNavigationSecondaryVariants,
} from "./desktop-navigation.variants";

type NavigationPanelProps = {
  group: ResolvedNavigationGroup;
  pathname: string;
  currentLinkId?: string;
};

type PanelLinkProps = {
  item: ResolvedNavigationLink;
  pathname: string;
  currentLinkId?: string;
};

function getLinkCurrent({ item, pathname, currentLinkId }: PanelLinkProps) {
  if (item.id !== currentLinkId) {
    return undefined;
  }

  return getNavigationCurrent({
    pathname,
    href: item.href,
    relatedPaths: item.relatedPaths,
  });
}

function PanelArrow() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={[
        "size-4 shrink-0",
        "transition-transform duration-200",
        "group-hover:translate-x-0.5",
        "motion-reduce:transition-none",
        "motion-reduce:transform-none",
      ].join(" ")}
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );
}

function PanelLink(props: PanelLinkProps) {
  const { item } = props;

  const current = getLinkCurrent(props);

  return (
    <NavigationMenu.Link asChild aria-current={current}>
      <IntentLink
        href={item.href}
        aria-current={current}
        className={desktopNavigationPanelLinkVariants({
          active: current !== undefined,
        })}
      >
        {item.icon && (
          <span
            aria-hidden="true"
            className={desktopNavigationIconVariants({
              active: current !== undefined,
            })}
          >
            <NavigationIcon name={item.icon} className="size-5" />
          </span>
        )}

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm leading-snug font-semibold">
            {item.label}
          </span>

          {item.description && (
            <span className="text-xs leading-relaxed text-foreground/80">
              {item.description}
            </span>
          )}
        </span>

        <PanelArrow />
      </IntentLink>
    </NavigationMenu.Link>
  );
}

function FeaturedLink(props: PanelLinkProps) {
  const { item } = props;

  const current = getLinkCurrent(props);

  return (
    <NavigationMenu.Link asChild aria-current={current}>
      <IntentLink
        href={item.href}
        aria-current={current}
        className={desktopNavigationFeaturedVariants()}
      >
        <span className="flex flex-col gap-4">
          <span className="text-xs font-semibold tracking-wide">
            {item.label}
          </span>

          {item.description && (
            <span className="text-2xl leading-tight font-medium">
              {item.description}
            </span>
          )}
        </span>

        <span aria-hidden="true" className="flex justify-end">
          <PanelArrow />
        </span>
      </IntentLink>
    </NavigationMenu.Link>
  );
}

export function NavigationPanel({
  group,
  pathname,
  currentLinkId,
}: NavigationPanelProps) {
  const featured = group.children.find((item) => item.placement === "featured");

  const primaryLinks = group.children.filter(
    (item) => item.id !== featured?.id && item.placement !== "secondary",
  );

  const secondaryLinks = group.children.filter(
    (item) => item.placement === "secondary",
  );

  return (
    <div
      className={desktopNavigationPanelVariants({
        featured: Boolean(featured),
      })}
    >
      <div
        className={desktopNavigationPanelLayoutVariants({
          featured: Boolean(featured),
        })}
      >
        {featured && (
          <FeaturedLink
            item={featured}
            pathname={pathname}
            currentLinkId={currentLinkId}
          />
        )}

        <ul className="m-0 flex min-w-0 list-none flex-col gap-1 p-0">
          {primaryLinks.map((item) => (
            <li key={item.id}>
              <PanelLink
                item={item}
                pathname={pathname}
                currentLinkId={currentLinkId}
              />
            </li>
          ))}
        </ul>
      </div>

      {secondaryLinks.length > 0 && (
        <ul className={desktopNavigationSecondaryVariants()}>
          {secondaryLinks.map((item) => (
            <li key={item.id}>
              <PanelLink
                item={item}
                pathname={pathname}
                currentLinkId={currentLinkId}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
