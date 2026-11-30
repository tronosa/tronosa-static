import { useId } from "react";

import { Picture } from "@/components/media/Picture";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Typography } from "@/components/ui/Typography";

import { cn } from "@/lib/cn";

import { IMAGE_QUALITY } from "@/lib/media/image-quality";
import { IMAGE_SIZES } from "@/lib/media/image-sizes";

import {
  editorialHeroVariants,
  editorialHeroLayoutVariants,
  editorialHeroContentVariants,
  editorialHeroHeadingVariants,
  editorialHeroEyebrowVariants,
  editorialHeroEyebrowMarkerVariants,
  editorialHeroTitleVariants,
  editorialHeroDescriptionVariants,
  editorialHeroCtaVariants,
  editorialHeroMediaVariants,
  editorialHeroImageVariants,
} from "./editorial-hero.variants";

import type { EditorialHeroProps } from "./types";

export function EditorialHero({
  eyebrow,
  title,
  description,
  image,
  imagePosition = "right",
  imageRatio = "portrait",
  layout = "text-dominant",
  cta,
  className,
}: EditorialHeroProps) {
  const headingId = useId();

  const imageSizes =
    layout === "balanced"
      ? IMAGE_SIZES.editorialHeroBalanced
      : IMAGE_SIZES.editorialHeroTextDominant;

  return (
    <Section
      aria-labelledby={headingId}
      data-editorial-hero
      data-editorial-hero-layout={layout}
      className={cn(editorialHeroVariants(), className)}
    >
      <Container size="wide">
        <div
          className={editorialHeroLayoutVariants({
            layout,
            imagePosition,
          })}
        >
          <div
            data-editorial-hero-content
            className={editorialHeroContentVariants({
              imagePosition,
            })}
          >
            <div className={editorialHeroHeadingVariants()}>
              {eyebrow && (
                <Typography
                  as="p"
                  variant="caption"
                  tone="accent"
                  weight="semibold"
                  className={editorialHeroEyebrowVariants()}
                >
                  <span
                    aria-hidden="true"
                    className={editorialHeroEyebrowMarkerVariants()}
                  />

                  <span>{eyebrow}</span>
                </Typography>
              )}

              <Typography
                as="h1"
                id={headingId}
                variant="display"
                tone="accent"
                weight="medium"
                className={editorialHeroTitleVariants()}
              >
                {title}
              </Typography>

              {description && (
                <Typography
                  as="p"
                  variant="lead"
                  tone="default"
                  className={editorialHeroDescriptionVariants()}
                >
                  {description}
                </Typography>
              )}
            </div>

            {cta && (
              <Button
                asChild
                variant="primary"
                size="md"
                arrow
                className={editorialHeroCtaVariants()}
              >
                <a href={`#${cta.targetId}`} data-editorial-hero-cta>
                  {cta.label}
                </a>
              </Button>
            )}
          </div>

          <div
            data-editorial-hero-media
            className={editorialHeroMediaVariants({
              imagePosition,
              imageRatio,
            })}
          >
            <Picture
              {...image}
              ratio="fill"
              fit="cover"
              sizes={imageSizes}
              quality={IMAGE_QUALITY.hero}
              loading="eager"
              fetchPriority="high"
              imageClassName={editorialHeroImageVariants()}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}
