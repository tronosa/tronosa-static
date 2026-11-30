import { useId } from "react";

import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Typography } from "@/components/ui/Typography";

import { cn } from "@/lib/cn";

import type { TextHeroProps } from "./types";

export function TextHero({
  eyebrow,
  title,
  description,
  alignment = "left",
  className,
}: TextHeroProps) {
  const titleId = useId();

  const centered = alignment === "center";

  return (
    <Section data-text-hero aria-labelledby={titleId} className={className}>
      <Container size="wide">
        <div
          className={cn(
            "flex min-w-0 max-w-5xl flex-col gap-5 md:gap-6",
            centered && "mx-auto items-center",
          )}
        >
          {eyebrow && (
            <Typography
              as="p"
              variant="caption"
              tone="accent"
              weight="semibold"
              align={alignment}
              className="uppercase tracking-[0.16em]"
            >
              {eyebrow}
            </Typography>
          )}

          <Typography
            id={titleId}
            as="h1"
            variant="display"
            tone="accent"
            weight="medium"
            align={alignment}
            className="w-full text-balance"
          >
            {title}
          </Typography>

          {description && (
            <Typography
              as="p"
              variant="lead"
              align={alignment}
              className="max-w-3xl text-pretty"
            >
              {description}
            </Typography>
          )}
        </div>
      </Container>
    </Section>
  );
}
