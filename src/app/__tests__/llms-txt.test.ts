import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { SEO_LANDING_SLUGS } from "@/app/(main)/(seo-landings)/seo-landing-definitions";

const LLMS_TXT = readFileSync(
  path.join(import.meta.dirname, "../../../public/llms.txt"),
  "utf8",
);

describe("public/llms.txt", () => {
  it("links every SEO landing, so a new one can't be left out", () => {
    for (const slug of SEO_LANDING_SLUGS) {
      expect(LLMS_TXT).toContain(`](https://easyinvoicepdf.com/${slug})`);
    }
  });

  it("never claims the PDF is unbranded, since every PDF has a footer credit", () => {
    expect(LLMS_TXT).toContain("small footer credit");

    expect(LLMS_TXT).not.toMatch(/no branding|unbranded/i);
  });
});
