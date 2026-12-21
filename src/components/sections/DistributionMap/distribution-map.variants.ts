import { cva } from "class-variance-authority";
import { eyebrowVariants } from "@/components/ui/Typography/eyebrow.variants";

export const distributionMapEyebrowVariants = cva([
  eyebrowVariants(),
  "distribution-map__eyebrow inline-block",
]);
