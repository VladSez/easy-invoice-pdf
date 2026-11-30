// @vitest-environment node

import { decompressFromEncodedURIComponent } from "lz-string";
import { describe, expect, it, vi } from "vitest";

import { extractPdfText } from "@/app/api/generate-invoice/__tests__/pdf-test-utils";
import { renderInvoicePdfBuffer } from "@/app/api/generate-invoice/render-pdf-on-server";
import { invoiceSchema } from "@/app/schema";
import { decompressInvoiceData } from "@/utils/url-compression";

import { TABLE_ENDS_AT_PAGE_BOTTOM_SHARE_DATA } from "./fixtures/table-ends-at-page-bottom-share-link";

// Real PDF rendering (font fetch + @react-pdf layout) takes seconds on a cold worker
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

vi.mock("@/env", async () => {
  // dynamic import: vi.mock factories are hoisted above the static imports
  const { TEST_ENV } =
    await import("@/app/api/generate-invoice/__tests__/test-env");

  return { env: TEST_ENV };
});

describe("items table near the bottom of the first page", () => {
  // react-pdf counts a node's bottom margin as space it needs on the page, so a table that
  // fit but ended within its marginBottom of the page bottom moved whole to page 2
  it("keeps the table on page 1 when it ends right at the page bottom", async () => {
    const invoiceData = invoiceSchema.parse(
      decompressInvoiceData(
        JSON.parse(
          decompressFromEncodedURIComponent(
            TABLE_ENDS_AT_PAGE_BOTTOM_SHARE_DATA,
          ),
        ),
      ),
    );

    const firstPageText = await extractPdfText(
      await renderInvoicePdfBuffer({ invoiceData }),
    );

    // the table header and the first item, both on the first page
    expect(firstPageText).toContain("Nettobedrag");
    expect(firstPageText).toContain("Software Development");
  });
});
