import type { z } from "zod";

import type {
  editorialLinkItemSchema,
  editorialLinkCollectionContentSchema,
  editorialLinkCollectionSectionSchema,
} from "./editorial-link-collection.schema";

export type EditorialLinkItem = z.infer<typeof editorialLinkItemSchema>;

export type EditorialLinkCollectionContent = z.infer<
  typeof editorialLinkCollectionContentSchema
>;

export type EditorialLinkCollectionSection = z.infer<
  typeof editorialLinkCollectionSectionSchema
>;

export type EditorialLinkCollectionProps = EditorialLinkCollectionContent & {
  className?: string;
};

export type ResolvedEditorialLinkItem = EditorialLinkItem & {
  href: string | null;
};
