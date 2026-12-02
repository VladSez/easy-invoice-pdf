// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import {
  extractPdfText,
  SERVER_PDF_MOCK_INVOICE_DATA,
} from "@/app/api/generate-invoice/__tests__/pdf-test-utils";
import { renderInvoicePdfBuffer } from "@/app/api/generate-invoice/render-pdf-on-server";

// Real PDF rendering (font fetch + @react-pdf layout) takes seconds on a cold worker
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

vi.mock("@/env", async () => {
  // dynamic import: vi.mock factories are hoisted above the static imports
  const { TEST_ENV } =
    await import("@/app/api/generate-invoice/__tests__/test-env");

  return { env: TEST_ENV };
});

describe("the gross amount column heading in the default template", () => {
  it("prints the language's headings when none was typed", async () => {
    const text = await renderText({ grossAmountColumnLabel: "" });

    // the narrow column wraps it, so pdf.js joins the two lines with spaces
    expect(text).toMatch(/Gross\s+amount/);
    // the VAT summary's short heading, right after its VAT column
    expect(text).toMatch(/VAT\s+Gross/);
  });

  it("prints a typed heading in the items table and the VAT summary", async () => {
    const text = await renderText({ grossAmountColumnLabel: "Line total" });

    expect(text.match(/Line\s+total/g)).toHaveLength(2);
    expect(text).not.toContain("Gross");
  });
});

async function renderText({
  grossAmountColumnLabel,
}: {
  grossAmountColumnLabel: string;
}) {
  return extractPdfText(
    await renderInvoicePdfBuffer({
      invoiceData: {
        ...SERVER_PDF_MOCK_INVOICE_DATA,
        template: "default",
        grossAmountColumnLabel,
      },
    }),
  );
}
