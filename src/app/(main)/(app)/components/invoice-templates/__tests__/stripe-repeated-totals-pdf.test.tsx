// @vitest-environment node

// IMPORTANT: it's fine to use this import directly in a node test
// eslint-disable-next-line no-restricted-imports
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it, vi } from "vitest";

import { calculateItemTotals } from "@/app/(main)/(app)/components/invoice-form/utils/calculate-item-totals";
import {
  extractPdfText,
  SERVER_PDF_MOCK_INVOICE_DATA,
} from "@/app/api/generate-invoice/__tests__/pdf-test-utils";
import { SERVER_INVOICE_PDF_FONTS } from "@/app/api/generate-invoice/server-invoice-pdf-fonts";
import type { InvoiceData } from "@/app/schema";

import { StripeInvoicePdfTemplate } from "../invoice-pdf-stripe-template";

// Real PDF rendering (font fetch + @react-pdf layout) takes seconds on a cold worker
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

vi.mock("@/env", async () => {
  // dynamic import: vi.mock factories are hoisted above the static imports
  const { TEST_ENV } =
    await import("@/app/api/generate-invoice/__tests__/test-env");

  return { env: TEST_ENV };
});

// The template registers Inter on the browser build of react-pdf; `renderToBuffer` here is
// the node build, which keeps its own font registry
Font.register({
  family: "Inter",
  fonts: [
    {
      src: SERVER_INVOICE_PDF_FONTS.STRIPE_TEMPLATE.INTER_REGULAR,
      fontWeight: 400,
    },
    {
      src: SERVER_INVOICE_PDF_FONTS.STRIPE_TEMPLATE.INTER_MEDIUM,
      fontWeight: 500,
    },
    {
      src: SERVER_INVOICE_PDF_FONTS.STRIPE_TEMPLATE.INTER_SEMIBOLD,
      fontWeight: 600,
    },
  ],
});

/** The "Total" row's label on its own, not the start of "Total excluding tax". */
const TOTAL_ROW_LABEL = /\bTotal\b(?! excluding)/;

describe("the Stripe template's repeated totals rows", () => {
  it("prints Total excluding tax and Total when an invoice predates the switches", async () => {
    const text = await renderStripeText({});

    expect(text).toContain("Subtotal");
    expect(text).toContain("Total excluding tax");
    expect(text).toMatch(TOTAL_ROW_LABEL);
    expect(text).toContain("Amount Due");
  });

  it("leaves out the rows that are switched off, and keeps Subtotal and Amount Due", async () => {
    const text = await renderStripeText({
      stripeTotalExcludingTaxRowIsVisible: false,
      stripeTotalRowIsVisible: false,
    });

    expect(text).toContain("Subtotal");
    expect(text).not.toContain("Total excluding tax");
    expect(text).not.toMatch(TOTAL_ROW_LABEL);
    expect(text).toContain("Amount Due");
  });

  it("leaves out the Subtotal row when it is switched off", async () => {
    const text = await renderStripeText({ stripeSubtotalRowIsVisible: false });

    expect(text).not.toContain("Subtotal");
    expect(text).toContain("Total excluding tax");
    expect(text).toContain("Amount Due");
  });

  it("leaves out the tax rows when they are switched off", async () => {
    const text = await renderStripeText({ stripeVatRowsAreVisible: false });

    expect(text).not.toContain("VAT (8% on");
    expect(text).toContain("Total excluding tax");
    expect(text).toContain("Amount Due");
  });

  it("prints the typed labels of the totals rows", async () => {
    const text = await renderStripeText({
      subtotalLabel: "Net",
      totalExcludingTaxLabel: "Net total",
      totalLabel: "Gross total",
    });

    expect(text).not.toContain("Subtotal");
    expect(text).toContain("Net total");
    expect(text).toContain("Gross total");
    expect(text).toContain("Amount Due");
  });
});

/** Renders a one-item Stripe invoice with an 8% VAT rate, so every totals row can print. */
async function renderStripeText(overrides: Partial<InvoiceData>) {
  const item = calculateItemTotals({
    ...SERVER_PDF_MOCK_INVOICE_DATA.items[0],
    vat: 8,
  });

  if (!item) throw new Error("the mock item did not calculate");

  const invoiceData: InvoiceData = {
    ...SERVER_PDF_MOCK_INVOICE_DATA,
    template: "stripe",
    items: [item],
    total: item.preTaxAmount,
    ...overrides,
  };

  return await extractPdfText(
    await renderToBuffer(
      <StripeInvoicePdfTemplate invoiceData={invoiceData} />,
    ),
  );
}
