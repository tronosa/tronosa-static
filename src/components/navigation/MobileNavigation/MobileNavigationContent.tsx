"use client";

import * as Accordion from "@radix-ui/react-accordion";

import { Button } from "@/components/ui/Button";

import { usePathname } from "@/i18n/navigation";

import { IntentLink } from "../IntentLink";

import {
  getCurrentNavigationLink,
  getNavigationCurrent,
  isNavigationItemActive,
} from "../navigation-current";

import type {
  ResolvedNavigationItem,
  ResolvedNavigationLink,
} from "../navigation.types";

import {
  mobileNavigationListVariants,
  mobileNavigationLinkVariants,
  mobileNavigationGroupVariants,
  mobileNavigationGroupTriggerVariants,
  mobileNavigationGroupContentVariants,
  mobileNavigationChildrenVariants,
  mobileNavigationChildLinkVariants,
  mobileNavigationIndexVariants,
  mobileNavigationArrowVariants,
} from "./mobile-navigation.variants";

type MobileNavigationContentProps = {
  items: readonly ResolvedNavigationItem[];
  ariaLabel: string;
};

type MobileNavigationChildProps = {
  item: ResolvedNavigationLink;
  pathname: string;
  currentLinkId: string | undefined;
};

function NavigationArrow() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={mobileNavigationArrowVariants()}
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );
}

function AccordionIndicator() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      className="size-5 shrink-0"
    >
      <path d="M5 12h14" />

      <path
        d="M12 5v14"
        className={[
          "origin-center",
          "transition-transform duration-200",
          "group-data-[state=open]:rotate-90",
          "motion-reduce:transition-none",
        ].join(" ")}
      />
    </svg>
  );
}

function NavigationIndex({ index }: { index: number }) {
  return (
    <span aria-hidden="true" className={mobileNavigationIndexVariants()}>
      {String(index + 1).padStart(2, "0")}
    </span>
  );
}

function MobileNavigationChild({
  item,
  pathname,
  currentLinkId,
}: MobileNavigationChildProps) {
  const current =
    item.id === currentLinkId
      ? getNavigationCurrent({
          pathname,
          href: item.href,
          relatedPaths: item.relatedPaths,
        })
      : undefined;

  return (
    <IntentLink
      href={item.href}
      aria-current={current}
      className={mobileNavigationChildLinkVariants({
        active: current !== undefined,
        placement: item.placement,
      })}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="wrap-break-word">{item.label}</span>

        {item.description && (
          <span className="text-sm leading-relaxed font-normal text-foreground/80">
            {item.description}
          </span>
        )}
      </span>

      <NavigationArrow />
    </IntentLink>
  );
}

export function MobileNavigationContent({
  items,
  ariaLabel,
}: MobileNavigationContentProps) {
  const pathname = usePathname();

  const currentLink = getCurrentNavigationLink(pathname, items);

  const activeGroup = items.find(
    (item) =>
      item.kind === "group" && isNavigationItemActive(item, currentLink?.id),
  );

  return (
    <nav aria-label={ariaLabel} data-mobile-navigation>
      <Accordion.Root
        key={pathname}
        type="single"
        collapsible
        defaultValue={activeGroup?.id ?? ""}
        asChild
      >
        <ul role="list" className={mobileNavigationListVariants()}>
          {items.map((item, index) => {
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
                  <li key={item.id} className="mt-8">
                    <Button
                      asChild
                      variant="primary"
                      size="lg"
                      arrow
                      className="w-full"
                    >
                      <IntentLink
                        href={item.href}
                        aria-current={current}
                        className={
                          active ? "underline underline-offset-4" : undefined
                        }
                      >
                        {item.label}
                      </IntentLink>
                    </Button>
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <IntentLink
                    href={item.href}
                    aria-current={current}
                    className={mobileNavigationLinkVariants({
                      active,
                    })}
                  >
                    <span className="flex min-w-0 flex-1 items-baseline gap-3">
                      <NavigationIndex index={index} />

                      <span className="wrap-break-word">{item.label}</span>
                    </span>

                    <NavigationArrow />
                  </IntentLink>
                </li>
              );
            }

            return (
              <Accordion.Item key={item.id} value={item.id} asChild>
                <li className={mobileNavigationGroupVariants()}>
                  <Accordion.Header asChild>
                    <h2>
                      <Accordion.Trigger
                        data-navigation-group={item.id}
                        className={mobileNavigationGroupTriggerVariants({
                          active,
                        })}
                      >
                        <span className="flex min-w-0 flex-1 items-baseline gap-3">
                          <NavigationIndex index={index} />

                          <span className="wrap-break-word">{item.label}</span>
                        </span>

                        <AccordionIndicator />
                      </Accordion.Trigger>
                    </h2>
                  </Accordion.Header>

                  <Accordion.Content
                    className={mobileNavigationGroupContentVariants()}
                  >
                    <ul
                      role="list"
                      className={mobileNavigationChildrenVariants()}
                    >
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <MobileNavigationChild
                            item={child}
                            pathname={pathname}
                            currentLinkId={currentLink?.id}
                          />
                        </li>
                      ))}
                    </ul>
                  </Accordion.Content>
                </li>
              </Accordion.Item>
            );
          })}
        </ul>
      </Accordion.Root>
    </nav>
  );
}
