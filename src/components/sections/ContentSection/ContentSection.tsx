import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RichText } from "@/components/ui/RichText";
import { Section } from "@/components/ui/Section";

import { cn } from "@/lib/cn";

import {
  contentSectionVariants,
  contentSectionContainerVariants,
  contentSectionBodyVariants,
  contentSectionGridVariants,
  contentSectionCardVariants,
  contentSectionCardBodyVariants,
  contentSectionDocumentVariants,
} from "./content-section.variants";

import type { ContentSectionProps } from "./types";

export function ContentSection({
  width,
  layout = "prose",
  blocks,
  document,
}: ContentSectionProps) {
  const isCardLayout = layout === "cards";

  const cards = isCardLayout
    ? Array.from({ length: blocks.length / 2 }, (_, index) =>
        blocks.slice(index * 2, index * 2 + 2),
      )
    : [];

  return (
    <Section className={contentSectionVariants()}>
      <Container size="wide">
        {isCardLayout ? (
          <div data-content-card-grid className={contentSectionGridVariants()}>
            {cards.map((card, index) => (
              <div
                key={index}
                data-content-card
                className={contentSectionCardVariants()}
              >
                <RichText
                  content={card}
                  className={contentSectionCardBodyVariants()}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className={contentSectionContainerVariants({ width })}>
            <RichText
              content={blocks}
              className={contentSectionBodyVariants()}
            />
          </div>
        )}

        {document && (
          <div
            className={cn(
              contentSectionDocumentVariants(),
              !isCardLayout && contentSectionContainerVariants({ width }),
            )}
          >
            <Button asChild variant="outline" size="lg" arrow>
              <a href={document.href} download>
                {document.label}
              </a>
            </Button>
          </div>
        )}
      </Container>
    </Section>
  );
}
