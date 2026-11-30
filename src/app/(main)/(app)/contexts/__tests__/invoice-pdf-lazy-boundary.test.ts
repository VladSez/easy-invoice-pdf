import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The app page imports the provider statically, so anything the provider imports
 * statically is in the page's first chunk. The PDF engine must reach it only through
 * the dynamic import in `lazy-invoice-pdf-generator.tsx`, or the form waits for it
 * again (~8s to first content on a throttled phone).
 */
const STATICALLY_LOADED_MODULES = [
  "invoice-pdf-instance-context.tsx",
  "lazy-invoice-pdf-generator.tsx",
];

const PDF_ENGINE_IMPORT =
  /^import\s(?!type\b)[^;]*from\s+["'](@react-pdf\/[^"']*|[^"']*invoice-templates[^"']*|\.\/invoice-pdf-generator)["']/m;

describe("PDF engine lazy-load boundary", () => {
  it.each(STATICALLY_LOADED_MODULES)(
    "%s doesn't import the PDF engine statically",
    (fileName) => {
      const source = readFileSync(
        path.join(import.meta.dirname, "..", fileName),
        "utf8",
      );

      expect(source).not.toMatch(PDF_ENGINE_IMPORT);
    },
  );
});
