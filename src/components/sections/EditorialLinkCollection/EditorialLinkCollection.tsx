import { useId } from "react";

import { getLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { Picture } from "@/components/media/Picture";

import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Typography } from "@/components/ui/Typography";

import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";

import { cn } from "@/lib/cn";
import { IMAGE_SIZES } from "@/lib/media/image-sizes";
import { IMAGE_QUALITY } from "@/lib/media/image-quality";

import { resolveEditorialLinks } from "./editorial-link-collection.server";

import {
  editorialLinkCollectionVariants,
  editorialLinkCollectionLayoutVariants,
  editorialLinkCollectionHeaderVariants,
  editorialLinkCollectionEyebrowVariants,
  editorialLinkCollectionMarkerVariants,
  editorialLinkCollectionTitleVariants,
  editorialLinkCollectionDescriptionVariants,
  editorialLinkCollectionGridVariants,
  editorialLinkCollectionItemVariants,
  editorialLinkCollectionCardVariants,
  editorialLinkCollectionMediaVariants,
  editorialLinkCollectionImageVariants,
  editorialLinkCollectionBodyVariants,
  editorialLinkCollectionNumberVariants,
  editorialLinkCollectionHeadingVariants,
  editorialLinkCollectionCardTitleVariants,
  editorialLinkCollectionCardDescriptionVariants,
  editorialLinkCollectionArrowVariants,
  editorialLinkCollectionArrowIconVariants,
} from "./editorial-link-collection.variants";

import type {
  EditorialLinkCollectionProps,
  ResolvedEditorialLinkItem,
} from "./types";

interface EditorialLinkCardProps {
  item: ResolvedEditorialLinkItem;
  index: number;
  sizes: string;
}

function EditorialLinkArrow() {
  return (
    <span aria-hidden="true" className={editorialLinkCollectionArrowVariants()}>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={editorialLinkCollectionArrowIconVariants()}
      >
        <path d="M6 18 18 6" />
        <path d="M8 6h10v10" />
      </svg>
    </span>
  );
}

function EditorialLinkCard({ item, index, sizes }: EditorialLinkCardProps) {
  const id = useId();

  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  const interactive = item.href !== null;

  const cardClassName = editorialLinkCollectionCardVariants({
    interactive,
  });

  const cardContent = (
    <>
      <div className={editorialLinkCollectionMediaVariants()}>
        <Picture
          {...item.image}
          ratio="fill"
          fit="cover"
          sizes={sizes}
          quality={IMAGE_QUALITY.editorial}
          loading="lazy"
          fetchPriority="auto"
          imageClassName={editorialLinkCollectionImageVariants({
            interactive,
          })}
        />
      </div>

      <div className={editorialLinkCollectionBodyVariants()}>
        <Typography
          as="span"
          variant="caption"
          tone="accent"
          aria-hidden="true"
          className={editorialLinkCollectionNumberVariants()}
        >
          {String(index + 1).padStart(2, "0")}
        </Typography>

        <div className={editorialLinkCollectionHeadingVariants()}>
          <Typography
            as="h3"
            id={titleId}
            variant="h3"
            tone="accent"
            weight="medium"
            className={editorialLinkCollectionCardTitleVariants()}
          >
            {item.title}
          </Typography>

          {interactive && <EditorialLinkArrow />}
        </div>

        <Typography
          as="p"
          id={descriptionId}
          variant="body"
          tone="default"
          className={editorialLinkCollectionCardDescriptionVariants()}
        >
          {item.description}
        </Typography>
      </div>
    </>
  );

  return (
    <li
      data-editorial-link-item={item.pageId}
      className={editorialLinkCollectionItemVariants()}
    >
      {item.href !== null ? (
        <Link
          href={item.href}
          prefetch={false}
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          className={cardClassName}
          data-editorial-link
        >
          {cardContent}
        </Link>
      ) : (
        <div className={cardClassName} data-editorial-link-preview>
          {cardContent}
        </div>
      )}
    </li>
  );
}

async function EditorialLinkCollectionContent({
  eyebrow,
  title,
  description,
  items,
  className,
  headingId,
}: EditorialLinkCollectionProps & {
  headingId: string;
}) {
  const locale = await getLocale();

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const resolvedItems = resolveEditorialLinks(items, locale);

  if (resolvedItems.length === 0) {
    return null;
  }

  const single = resolvedItems.length === 1;

  const sizes = single
    ? IMAGE_SIZES.editorialLinkCollectionSingle
    : IMAGE_SIZES.editorialLinkCollection;

  return (
    <Section
      aria-labelledby={headingId}
      data-editorial-link-collection
      className={cn(editorialLinkCollectionVariants(), className)}
    >
      <Container size="wide">
        <div className={editorialLinkCollectionLayoutVariants()}>
          <div className={editorialLinkCollectionHeaderVariants()}>
            {eyebrow && (
              <Typography
                as="p"
                variant="caption"
                tone="accent"
                weight="semibold"
                className={editorialLinkCollectionEyebrowVariants()}
              >
                <span
                  aria-hidden="true"
                  className={editorialLinkCollectionMarkerVariants()}
                />

                <span>{eyebrow}</span>
              </Typography>
            )}

            <Typography
              as="h2"
              id={headingId}
              variant="h2"
              tone="accent"
              weight="medium"
              className={editorialLinkCollectionTitleVariants()}
            >
              {title}
            </Typography>

            {description && (
              <Typography
                as="p"
                variant="lead"
                tone="default"
                className={editorialLinkCollectionDescriptionVariants()}
              >
                {description}
              </Typography>
            )}
          </div>

          <ul
            role="list"
            className={editorialLinkCollectionGridVariants({
              single,
            })}
          >
            {resolvedItems.map((item, index) => (
              <EditorialLinkCard
                key={item.pageId}
                item={item}
                index={index}
                sizes={sizes}
              />
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

export function EditorialLinkCollection(props: EditorialLinkCollectionProps) {
  const headingId = useId();

  return <EditorialLinkCollectionContent {...props} headingId={headingId} />;
}
