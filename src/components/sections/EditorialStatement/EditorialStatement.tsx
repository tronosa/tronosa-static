import { useId } from "react";

import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Typography } from "@/components/ui/Typography";

import {
  editorialStatementVariants,
  editorialStatementHeaderVariants,
  editorialStatementEyebrowVariants,
  editorialStatementTitleVariants,
  editorialStatementDescriptionVariants,
  editorialStatementGridVariants,
  editorialStatementItemVariants,
  editorialStatementNumberVariants,
  editorialStatementItemTitleVariants,
  editorialStatementItemDescriptionVariants,
} from "./editorial-statement.variants";

import type { EditorialStatementProps } from "./types";

export function EditorialStatement(props: EditorialStatementProps) {
  const titleId = useId();

  const { id, title, eyebrow, description, layout, className } = props;

  const centered = layout === "panel" || layout === "statement";

  const inverse = layout === "statement";

  const alignment = centered ? "center" : "left";

  return (
    <Section
      id={id}
      data-editorial-statement
      data-layout={layout}
      aria-labelledby={titleId}
      className={className}
      style={{
        scrollMarginTop: "var(--hero-content-offset)",
      }}
    >
      <Container size="wide">
        <div className={editorialStatementVariants({ layout })}>
          <header className={editorialStatementHeaderVariants()}>
            {eyebrow && (
              <Typography
                as="p"
                align={alignment}
                variant={null}
                tone={null}
                weight={null}
                className={editorialStatementEyebrowVariants({
                  tone: inverse ? "inverse" : "default",
                })}
              >
                {eyebrow}
              </Typography>
            )}

            <Typography
              id={titleId}
              as="h2"
              variant="h2"
              tone={inverse ? "inverse" : "accent"}
              weight="medium"
              align={alignment}
              className={editorialStatementTitleVariants()}
            >
              {title}
            </Typography>
          </header>

          {description && (
            <Typography
              as="p"
              variant="lead"
              tone={inverse ? "inverse" : "default"}
              align={alignment}
              className={editorialStatementDescriptionVariants()}
            >
              {description}
            </Typography>
          )}

          {props.layout === "columns" && (
            <ul
              role="list"
              className={editorialStatementGridVariants({
                columns:
                  props.items.length === 4
                    ? 4
                    : props.items.length === 3
                      ? 3
                      : 2,
              })}
            >
              {props.items.map((item, index) => (
                <li
                  key={index}
                  data-editorial-statement-item
                  className={editorialStatementItemVariants()}
                >
                  <Typography
                    as="span"
                    variant="small"
                    tone="accent"
                    aria-hidden="true"
                    className={editorialStatementNumberVariants()}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </Typography>

                  <Typography
                    as="h3"
                    variant="h3"
                    tone="accent"
                    weight="medium"
                    className={editorialStatementItemTitleVariants()}
                  >
                    {item.title}
                  </Typography>

                  <Typography
                    as="p"
                    variant="body"
                    className={editorialStatementItemDescriptionVariants()}
                  >
                    {item.description}
                  </Typography>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </Section>
  );
}
