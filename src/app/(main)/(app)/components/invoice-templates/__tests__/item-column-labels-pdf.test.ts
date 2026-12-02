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

describe("the amount column headings in the default template", () => {
  it("prints the language's headings when none was typed", async () => {
    const text = await renderText({});

    // the narrow columns wrap them, so pdf.js joins the lines with spaces
    expect(text).toMatch(/Net\s+Amount/);
    expect(text).toMatch(/Gross\s+amount/);
    // the VAT summary's short headings, side by side
    expect(text).toMatch(/Net\s+VAT\s+Gross/);
  });

  it("prints a typed gross heading in the items table and the VAT summary", async () => {
    const text = await renderText({ grossAmountColumnLabel: "Line total" });

    expect(text.match(/Line\s+total/g)).toHaveLength(2);
    expect(text).not.toContain("Gross");
  });

  it("prints typed net and tax headings in both tables", async () => {
    const text = await renderText({
      netAmountColumnLabel: "Subtotal",
      vatAmountColumnLabel: "Tax due",
    });

    expect(text.match(/Subtotal/g)).toHaveLength(2);
    expect(text.match(/Tax\s+due/g)).toHaveLength(2);
    expect(text).not.toMatch(/Net\s+Amount/);
    expect(text).not.toMatch(/VAT\s+Amount/);
  });
});

describe("the name, quantity, unit and unit price headings", () => {
  it("prints typed headings in the default template", async () => {
    const text = await renderText({
      nameColumnLabel: "Service rendered",
      quantityColumnLabel: "Hours",
      unitPriceColumnLabel: "Hourly rate",
    });

    expect(text).toMatch(/Service\s+rendered/);
    expect(text).toContain("Hours");
    expect(text).toMatch(/Hourly\s+rate/);
    expect(text).not.toMatch(/Name\s+of\s+goods/);
  });

  it("prints typed headings in the Stripe template", async () => {
    const text = await renderText({
      template: "stripe",
      nameColumnLabel: "Service rendered",
      quantityColumnLabel: "Hours",
    });

    expect(text).toMatch(/Service\s+rendered/);
    expect(text).toContain("Hours");
    expect(text).not.toContain("Description");
  });
});

describe("the seller and buyer headings", () => {
  it("prints typed headings in the default template", async () => {
    const text = await renderText({
      sellerHeadingLabel: "From",
      buyerHeadingLabel: "Billed to",
    });

    expect(text).toContain("From");
    expect(text).toMatch(/Billed\s+to/);
    // the mock parties' notes read "Seller notes" and "Buyer notes"
    expect(text).not.toMatch(/\bSeller\b(?!\s+notes)/);
    expect(text).not.toMatch(/\bBuyer\b(?!\s+notes)/);
  });

  it("prints a typed buyer heading in the Stripe template", async () => {
    const text = await renderText({
      template: "stripe",
      buyerHeadingLabel: "Client",
    });

    expect(text).toContain("Client");
    expect(text).not.toContain("Bill to");
  });
});

describe("the total and due date labels", () => {
  it("prints typed labels in the default template", async () => {
    const text = await renderText({
      amountDueLabel: "Balance due",
      dueDateLabel: "Due date",
    });

    expect(text).toMatch(/Balance\s+due\s*:/);
    expect(text).toMatch(/Due\s+date\s*:/);
    expect(text).not.toContain("To pay");
    expect(text).not.toContain("Payment date");
  });

  it("prints typed labels in the Stripe template", async () => {
    const text = await renderText({
      template: "stripe",
      amountDueLabel: "Balance due",
      dueDateLabel: "Due by",
    });

    expect(text).toMatch(/Balance\s+due/);
    expect(text).toMatch(/Due\s+by/);
    expect(text).not.toContain("Amount Due");
    expect(text).not.toContain("Date due");
  });
});

async function renderText({ template = "default", ...labels }: ColumnLabels) {
  return extractPdfText(
    await renderInvoicePdfBuffer({
      invoiceData: {
        ...SERVER_PDF_MOCK_INVOICE_DATA,
        template,
        sellerHeadingLabel: "",
        buyerHeadingLabel: "",
        amountDueLabel: "",
        dueDateLabel: "",
        nameColumnLabel: "",
        quantityColumnLabel: "",
        unitColumnLabel: "",
        unitPriceColumnLabel: "",
        netAmountColumnLabel: "",
        vatAmountColumnLabel: "",
        grossAmountColumnLabel: "",
        ...labels,
      },
    }),
  );
}

interface ColumnLabels {
  /** The template to render, `default` unless a test picks another one. */
  template?: "default" | "stripe";
  /** A typed seller heading. */
  sellerHeadingLabel?: string;
  /** A typed buyer heading. */
  buyerHeadingLabel?: string;
  /** A typed label for the amount to pay. */
  amountDueLabel?: string;
  /** A typed label for the due date. */
  dueDateLabel?: string;
  /** A typed name heading. */
  nameColumnLabel?: string;
  /** A typed quantity heading. */
  quantityColumnLabel?: string;
  /** A typed unit heading. */
  unitColumnLabel?: string;
  /** A typed unit price heading. */
  unitPriceColumnLabel?: string;
  /** A typed net amount heading. */
  netAmountColumnLabel?: string;
  /** A typed tax amount heading. */
  vatAmountColumnLabel?: string;
  /** A typed gross amount heading. */
  grossAmountColumnLabel?: string;
}
