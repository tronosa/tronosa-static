import type { z } from "@/lib/validation/zod";

import type {
  editorialStatementContentSchema,
  editorialStatementItemSchema,
} from "./editorial-statement.schema";

export type EditorialStatementContent = z.infer<
  typeof editorialStatementContentSchema
>;

export type EditorialStatementItem = z.infer<
  typeof editorialStatementItemSchema
>;

export type EditorialStatementLayout = EditorialStatementContent["layout"];

export type EditorialStatementProps = EditorialStatementContent & {
  id?: string;
  className?: string;
};
