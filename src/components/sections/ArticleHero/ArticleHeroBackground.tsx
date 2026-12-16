import { BrandWordmark } from "@/components/ui/BrandWordmark";

import {
  articleHeroBackgroundVariants,
  articleHeroRingVariants,
  articleHeroBackgroundTextContainerVariants,
} from "./article-hero.variants";

import type { ArticleHeroBackgroundProps } from "./types";

const rings = Array.from({ length: 8 }, (_, index) => 220 + index * 140);

export function ArticleHeroBackground({
  backgroundText,
}: ArticleHeroBackgroundProps) {
  return (
    <div aria-hidden="true" className={articleHeroBackgroundVariants()}>
      {rings.map((size) => (
        <div
          key={size}
          className={articleHeroRingVariants()}
          style={{
            width: size,
            height: size,
          }}
        />
      ))}

      {backgroundText && (
        <div className={articleHeroBackgroundTextContainerVariants()}>
          <BrandWordmark className="w-[92%] max-w-360 text-white/5" />
        </div>
      )}
    </div>
  );
}
