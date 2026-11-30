"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import * as NavigationMenu from "@radix-ui/react-navigation-menu";

import { Button } from "@/components/ui/Button";

import { usePathname } from "@/i18n/navigation";

import { IntentLink } from "../IntentLink";

import {
  getCurrentNavigationLink,
  getNavigationCurrent,
  isNavigationItemActive,
} from "../navigation-current";

import type { ResolvedNavigationItem } from "../navigation.types";

import { NavigationPanel } from "./NavigationPanel";

import {
  desktopNavigationRootVariants,
  desktopNavigationListVariants,
  desktopNavigationLinkVariants,
  desktopNavigationTriggerVariants,
  desktopNavigationChevronVariants,
  desktopNavigationViewportPositionVariants,
  desktopNavigationViewportVariants,
  desktopNavigationContentVariants,
} from "./desktop-navigation.variants";

import "./desktop-navigation.css";

type DesktopNavigationClientProps = {
  items: readonly ResolvedNavigationItem[];
  ariaLabel: string;
};

const DESKTOP_MEDIA_QUERY = "(min-width: 1280px)";
const VIEWPORT_EDGE_GAP = 24;

export function DesktopNavigationClient(props: DesktopNavigationClientProps) {
  const pathname = usePathname();

  return (
    <DesktopNavigationMenu key={pathname} {...props} pathname={pathname} />
  );
}

function DesktopNavigationMenu({
  items,
  ariaLabel,
  pathname,
}: DesktopNavigationClientProps & {
  pathname: string;
}) {
  const [value, setValue] = useState("");

  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);

  const rootRef = useRef<HTMLElement>(null);

  const positionRef = useRef<HTMLDivElement>(null);

  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());

  const currentLink = getCurrentNavigationLink(pathname, items);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const position = positionRef.current;
    const trigger = triggerRefs.current.get(value);

    if (!value || !root || !position || !viewport || !trigger) {
      return;
    }

    function updatePosition() {
      if (!root || !position || !viewport || !trigger) {
        return;
      }

      const rootBounds = root.getBoundingClientRect();

      const triggerBounds = trigger.getBoundingClientRect();

      const viewportWidth = viewport.offsetWidth;

      if (viewportWidth === 0) {
        return;
      }

      const screenWidth = document.documentElement.clientWidth;

      const triggerCenter = triggerBounds.left + triggerBounds.width / 2;

      const desiredLeft = triggerCenter - viewportWidth / 2;

      const maximumLeft = Math.max(
        VIEWPORT_EDGE_GAP,
        screenWidth - viewportWidth - VIEWPORT_EDGE_GAP,
      );

      const clampedLeft = Math.min(
        Math.max(desiredLeft, VIEWPORT_EDGE_GAP),
        maximumLeft,
      );

      const relativeLeft = clampedLeft - rootBounds.left - root.clientLeft;

      position.style.setProperty(
        "--navigation-viewport-x",
        `${relativeLeft}px`,
      );
    }

    updatePosition();

    const observer = new ResizeObserver(updatePosition);

    observer.observe(root);
    observer.observe(viewport);
    observer.observe(trigger);

    const triggerElements = triggerRefs.current.values();

    for (const element of triggerElements) {
      observer.observe(element);
    }

    window.addEventListener("resize", updatePosition);

    return () => {
      observer.disconnect();

      window.removeEventListener("resize", updatePosition);
    };
  }, [value, viewport, items]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);

    function handleBreakpointChange() {
      if (!mediaQuery.matches) {
        setValue("");
      }
    }

    mediaQuery.addEventListener("change", handleBreakpointChange);

    return () => {
      mediaQuery.removeEventListener("change", handleBreakpointChange);
    };
  }, []);

  return (
    <NavigationMenu.Root
      ref={rootRef}
      aria-label={ariaLabel}
      value={value}
      onValueChange={setValue}
      delayDuration={150}
      skipDelayDuration={300}
      data-desktop-navigation
      className={desktopNavigationRootVariants()}
    >
      <NavigationMenu.List className={desktopNavigationListVariants()}>
        {items.map((item) => {
          const active = isNavigationItemActive(item, currentLink?.id);

          if (item.kind === "link") {
            const current = active
              ? getNavigationCurrent({
                  pathname,
                  href: item.href,
                  relatedPaths: item.relatedPaths,
                })
              : undefined;

            if (item.emphasis === "primary") {
              return (
                <NavigationMenu.Item key={item.id} className="ml-2">
                  <NavigationMenu.Link asChild aria-current={current}>
                    <Button
                      asChild
                      variant="primary"
                      size="sm"
                      arrow={false}
                      className="whitespace-nowrap"
                    >
                      <IntentLink
                        href={item.href}
                        aria-current={current}
                        className={active ? "font-bold" : undefined}
                      >
                        {item.label}
                      </IntentLink>
                    </Button>
                  </NavigationMenu.Link>
                </NavigationMenu.Item>
              );
            }

            return (
              <NavigationMenu.Item key={item.id}>
                <NavigationMenu.Link asChild aria-current={current}>
                  <IntentLink
                    href={item.href}
                    aria-current={current}
                    className={desktopNavigationLinkVariants({
                      active,
                    })}
                  >
                    {item.label}
                  </IntentLink>
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            );
          }

          return (
            <NavigationMenu.Item key={item.id} value={item.id}>
              <NavigationMenu.Trigger
                ref={(element) => {
                  if (element) {
                    triggerRefs.current.set(item.id, element);
                  } else {
                    triggerRefs.current.delete(item.id);
                  }
                }}
                data-navigation-group={item.id}
                className={desktopNavigationTriggerVariants({
                  active,
                })}
              >
                {item.label}

                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={desktopNavigationChevronVariants()}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </NavigationMenu.Trigger>

              <NavigationMenu.Content
                className={desktopNavigationContentVariants()}
              >
                <NavigationPanel
                  group={item}
                  pathname={pathname}
                  currentLinkId={currentLink?.id}
                />
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          );
        })}
      </NavigationMenu.List>

      <div
        ref={positionRef}
        data-state={value ? "open" : "closed"}
        className={desktopNavigationViewportPositionVariants()}
      >
        <NavigationMenu.Viewport
          ref={setViewport}
          className={desktopNavigationViewportVariants()}
        />
      </div>
    </NavigationMenu.Root>
  );
}
