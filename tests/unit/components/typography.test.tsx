import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { Typography } from "@/components/ui/Typography";

describe("Typography", () => {
  it("renders a paragraph by default", () => {
    const markup = renderToStaticMarkup(<Typography>Default text</Typography>);

    expect(markup).toMatch(/^<p\b/);
    expect(markup).toContain("Default text");
    expect(markup).toMatch(/<\/p>$/);
  });

  it("renders the specified semantic element", () => {
    const markup = renderToStaticMarkup(
      <Typography as="h2" variant="h2">
        Section heading
      </Typography>,
    );

    expect(markup).toMatch(/^<h2\b/);
    expect(markup).toContain("Section heading");
    expect(markup).toMatch(/<\/h2>$/);
  });

  it("renders the child element when asChild is enabled", () => {
    const markup = renderToStaticMarkup(
      <Typography asChild variant="body">
        <a href="https://example.com">Contact</a>
      </Typography>,
    );

    expect(markup).toMatch(/^<a\b/);
    expect(markup).toContain('href="https://example.com"');
    expect(markup).toContain("Contact");
    expect(markup).not.toContain("<p");
  });

  it("forwards custom HTML attributes", () => {
    const markup = renderToStaticMarkup(
      <Typography
        as="span"
        id="example-text"
        data-testid="typography"
        aria-label="Example label"
      >
        Example
      </Typography>,
    );

    expect(markup).toContain('id="example-text"');
    expect(markup).toContain('data-testid="typography"');
    expect(markup).toContain('aria-label="Example label"');
  });

  it("merges custom classes with typography styles", () => {
    const markup = renderToStaticMarkup(
      <Typography variant="body" weight="semibold" className="custom-class">
        Example
      </Typography>,
    );

    expect(markup).toContain("custom-class");
    expect(markup).toContain("font-semibold");
  });

  it("preserves child classes when using asChild", () => {
    const markup = renderToStaticMarkup(
      <Typography asChild className="parent-class">
        <span className="child-class">Example</span>
      </Typography>,
    );

    expect(markup).toMatch(/^<span\b/);
    expect(markup).toContain("parent-class");
    expect(markup).toContain("child-class");
    expect(markup).toContain("Example");
  });
});
