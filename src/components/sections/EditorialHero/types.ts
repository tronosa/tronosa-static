import type { z } from "zod";

import type {
  editorialHeroContentSchema,
  editorialHeroSectionSchema,
} from "./editorial-hero.schema";

export type EditorialHeroContent = z.infer<typeof editorialHeroContentSchema>;

export type EditorialHeroSection = z.infer<typeof editorialHeroSectionSchema>;

export type EditorialHeroProps = EditorialHeroContent & {
  className?: string;
};
