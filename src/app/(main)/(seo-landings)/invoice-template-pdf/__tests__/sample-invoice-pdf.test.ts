// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { extractPdfText } from "@/app/api/generate-invoice/__tests__/pdf-test-utils";
import { renderInvoicePdfBuffer } from "@/app/api/generate-invoice/render-pdf-on-server";
import { invoiceSchema } from "@/app/schema";

import { SAMPLE_INVOICE_PDF_DATA } from "../sample-invoice-pdf-data";

// Real PDF rendering (font load + @react-pdf layout) takes seconds on a cold worker
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

vi.mock("@/env", async () => {
  // dynamic import: vi.mock factories are hoisted above the static imports
  const { TEST_ENV } =
    await import("@/app/api/generate-invoice/__tests__/test-env");
  return { env: TEST_ENV };
});

describe("sample invoice PDF", () => {
  it("is valid invoice data whose total matches its lines", () => {
    expect(invoiceSchema.safeParse(SAMPLE_INVOICE_PDF_DATA).success).toBe(true);

    // 2,400 + 12 × 75 + 150 = 3,450 before tax, plus 8% sales tax
    expect(SAMPLE_INVOICE_PDF_DATA.total).toBe(3726);
  });

  it.each(["A4", "LETTER"] as const)(
    "renders on one %s page with its lines and the footer credit",
    async (pageSize) => {
      const buffer = await renderInvoicePdfBuffer({
        invoiceData: SAMPLE_INVOICE_PDF_DATA,
        pageSize,
      });

      // one page: a sample that spills onto a second sheet would look broken
      expect(buffer.toString("latin1").match(/\/Type \/Page\b/g)).toHaveLength(
        1,
      );

      const text = await extractPdfText(buffer);

      expect(text).toContain("Northwind Coffee Co.");
      expect(text).toContain("Website redesign (5 pages)");
      expect(text).toContain("Sales Tax");
      expect(text).toContain("easyinvoicepdf.com");
    },
  );
});
