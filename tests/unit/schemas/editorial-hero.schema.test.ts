import { describe, expect, it } from "vitest";

import {
  editorialHeroContentSchema,
  editorialHeroSectionSchema,
} from "@/components/sections/EditorialHero/editorial-hero.schema";

const validImage = {
  alt: "Water bottle on a stone surface",

  desktop: {
    src: "/images/placeholder.webp",
    width: 1200,
    height: 1600,
  },
};

const validContent = {
  eyebrow: "Partnerships",

  title: "Good business begins with a good choice.",

  description: "Discover our partnership opportunities.",

  image: validImage,
};

describe("EditorialHero content schema", () => {
  it("accepts valid editorial hero content", () => {
    const result = editorialHeroContentSchema.safeParse(validContent);

    expect(result.success).toBe(true);
  });

  it("applies default presentation values", () => {
    const result = editorialHeroContentSchema.parse(validContent);

    expect(result.imagePosition).toBe("right");
    expect(result.imageRatio).toBe("portrait");
    expect(result.layout).toBe("text-dominant");
  });

  it("accepts a minimal hero without optional content", () => {
    const result = editorialHeroContentSchema.safeParse({
      title: "A valid title",
      image: validImage,
    });

    expect(result.success).toBe(true);
  });

  it("trims editorial text", () => {
    const result = editorialHeroContentSchema.parse({
      ...validContent,
      eyebrow: "  Partnerships  ",
      title: "  A valid title  ",
      description: "  A valid description  ",
    });

    expect(result.eyebrow).toBe("Partnerships");
    expect(result.title).toBe("A valid title");
    expect(result.description).toBe("A valid description");
  });

  it.each(["", " ", "\n\t"])("rejects an empty title: %j", (title) => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,
      title,
    });

    expect(result.success).toBe(false);
  });

  it.each(["eyebrow", "description"] as const)(
    "rejects an empty %s",
    (field) => {
      const result = editorialHeroContentSchema.safeParse({
        ...validContent,
        [field]: " ",
      });

      expect(result.success).toBe(false);
    },
  );

  it.each(["left", "right"] as const)(
    "accepts image position %s",
    (imagePosition) => {
      const result = editorialHeroContentSchema.safeParse({
        ...validContent,
        imagePosition,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each(["portrait", "square"] as const)(
    "accepts image ratio %s",
    (imageRatio) => {
      const result = editorialHeroContentSchema.safeParse({
        ...validContent,
        imageRatio,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each(["balanced", "text-dominant"] as const)(
    "accepts layout %s",
    (layout) => {
      const result = editorialHeroContentSchema.safeParse({
        ...validContent,
        layout,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each([
    {
      imagePosition: "center",
    },
    {
      imageRatio: "landscape",
    },
    {
      layout: "custom",
    },
  ])("rejects unsupported presentation values: %j", (input) => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,
      ...input,
    });

    expect(result.success).toBe(false);
  });

  it("accepts responsive picture sources", () => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      image: {
        ...validImage,

        tablet: {
          src: "/images/placeholder.webp",
          width: 960,
          height: 720,
        },

        mobile: {
          src: "/images/placeholder.webp",
          width: 640,
          height: 480,
        },
      },
    });

    expect(result.success).toBe(true);
  });

  it("accepts a decorative image with an empty alt", () => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      image: {
        ...validImage,
        alt: "",
      },
    });

    expect(result.success).toBe(true);
  });

  it("rejects an image without a desktop source", () => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      image: {
        alt: "Water bottle",
      },
    });

    expect(result.success).toBe(false);
  });

  it.each([0, -1, 1200.5])("rejects invalid image width %s", (width) => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      image: {
        ...validImage,

        desktop: {
          ...validImage.desktop,
          width,
        },
      },
    });

    expect(result.success).toBe(false);
  });

  it("accepts a valid same-page CTA", () => {
    const result = editorialHeroContentSchema.parse({
      ...validContent,

      cta: {
        label: "Get in touch",
        targetId: "business-inquiry",
      },
    });

    expect(result.cta).toEqual({
      label: "Get in touch",
      targetId: "business-inquiry",
    });
  });

  it.each([
    "",
    "#business-inquiry",
    "/contact",
    "https://example.com",
    "javascript:alert(1)",
    "business inquiry",
    "BusinessInquiry",
    "business--inquiry",
    "business_inquiry",
    "business-inquiry-",
    "123-inquiry",
  ])("rejects an invalid CTA target: %j", (targetId) => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      cta: {
        label: "Get in touch",
        targetId,
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty CTA label", () => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      cta: {
        label: " ",
        targetId: "business-inquiry",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects unsupported CTA properties", () => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,

      cta: {
        label: "Get in touch",
        targetId: "business-inquiry",
        href: "https://example.com",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects arbitrary presentation properties", () => {
    const result = editorialHeroContentSchema.safeParse({
      ...validContent,
      className: "hidden",
      backgroundColor: "#ff0000",
    });

    expect(result.success).toBe(false);
  });
});

describe("EditorialHero section schema", () => {
  it("accepts a valid editorial hero section", () => {
    const result = editorialHeroSectionSchema.safeParse({
      id: "partners-editorial-hero",
      type: "editorial-hero",
      content: validContent,
    });

    expect(result.success).toBe(true);
  });

  it("rejects an incorrect section type", () => {
    const result = editorialHeroSectionSchema.safeParse({
      id: "partners-editorial-hero",
      type: "image-hero",
      content: validContent,
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty section identifier", () => {
    const result = editorialHeroSectionSchema.safeParse({
      id: " ",
      type: "editorial-hero",
      content: validContent,
    });

    expect(result.success).toBe(false);
  });

  it("rejects unsupported section properties", () => {
    const result = editorialHeroSectionSchema.safeParse({
      id: "partners-editorial-hero",
      type: "editorial-hero",
      content: validContent,
      unknown: true,
    });

    expect(result.success).toBe(false);
  });
});
