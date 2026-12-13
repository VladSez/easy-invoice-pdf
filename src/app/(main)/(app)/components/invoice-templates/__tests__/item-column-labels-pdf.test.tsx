// @vitest-environment node

// IMPORTANT: it's fine to use this import directly in a node test
// eslint-disable-next-line no-restricted-imports
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it, vi } from "vitest";

import {
  extractPdfText,
  SERVER_PDF_MOCK_INVOICE_DATA,
} from "@/app/api/generate-invoice/__tests__/pdf-test-utils";
import { renderInvoicePdfBuffer } from "@/app/api/generate-invoice/render-pdf-on-server";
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

// The Stripe template registers Inter on the browser build of react-pdf; `renderToBuffer`
// here is the node build, which keeps its own font registry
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

describe("the lines under the amount to pay in the default template", () => {
  it("prints all three under the language's labels by default", async () => {
    const text = await renderText({});

    expect(text).toMatch(/Paid\s*:/);
    expect(text).toMatch(/Left\s+to\s+pay\s*:/);
    expect(text).toMatch(/Amount\s+in\s+words\s*:/);
  });

  it("prints typed labels and leaves out the lines switched off", async () => {
    const text = await renderText({
      paidRowIsVisible: false,
      leftToPayRowIsVisible: false,
      amountInWordsLabel: "In words",
    });

    expect(text).not.toMatch(/Paid\s*:/);
    expect(text).not.toMatch(/Left\s+to\s+pay/);
    expect(text).not.toContain("Amount in words");
    expect(text).toMatch(/In\s+words\s*:/);
  });

  it("prints nothing paid and the whole total left when no amount was paid", async () => {
    const text = await renderPdfText({ ...SERVER_PDF_MOCK_INVOICE_DATA });

    expect(text).toMatch(/Paid\s*:\s*0\.00\s+EUR/);
    expect(text).toMatch(/Left\s+to\s+pay\s*:\s*10,000\.00\s+EUR/);
    expect(text).toMatch(/ten\s+thousand\s+EUR\s+00\/100/i);
  });

  it("takes the paid amount off the total for Left to pay", async () => {
    const text = await renderPdfText({
      ...SERVER_PDF_MOCK_INVOICE_DATA,
      paidAmount: 2500.5,
    });

    expect(text).toMatch(/Paid\s*:\s*2,500\.50\s+EUR/);
    expect(text).toMatch(/Left\s+to\s+pay\s*:\s*7,499\.50\s+EUR/);
    // the words still spell out the total until told otherwise
    expect(text).toMatch(/ten\s+thousand\s+EUR\s+00\/100/i);
  });

  it("spells out what's left to pay when picked", async () => {
    const text = await renderPdfText({
      ...SERVER_PDF_MOCK_INVOICE_DATA,
      paidAmount: 2500.5,
      amountInWordsSource: "leftToPay",
    });

    expect(text).toMatch(
      /seven\s+thousand\s+four\s+hundred\s+and\s+ninety-nine\s+EUR\s+50\/100/i,
    );
    expect(text).not.toMatch(/ten\s+thousand\s+EUR/i);
  });

  it("leaves nothing to pay, not a negative amount, when more than the total was paid", async () => {
    const text = await renderPdfText({
      ...SERVER_PDF_MOCK_INVOICE_DATA,
      paidAmount: 12_000,
    });

    expect(text).toMatch(/Left\s+to\s+pay\s*:\s*0\.00\s+EUR/);
  });

  it("still takes a hidden paid amount off the total", async () => {
    const text = await renderPdfText({
      ...SERVER_PDF_MOCK_INVOICE_DATA,
      paidAmount: 1000,
      paidRowIsVisible: false,
    });

    expect(text).not.toMatch(/Paid\s*:/);
    expect(text).toMatch(/Left\s+to\s+pay\s*:\s*9,000\.00\s+EUR/);
  });
});

describe("the number column and VAT summary labels", () => {
  it("prints the language's labels when none was typed", async () => {
    const text = await renderText({});

    expect(text).toMatch(/\bNo\b/);
    expect(text).toMatch(/VAT\s+rate/);
    expect(text).toMatch(/\bTotal\b/);
  });

  it("prints typed labels in the default template", async () => {
    const text = await renderText({
      itemNumberColumnLabel: "Pos.",
      vatSummaryRateLabel: "Tax band",
      vatSummaryTotalLabel: "Grand sum",
    });

    expect(text).toContain("Pos.");
    expect(text).not.toMatch(/VAT\s+rate/);
    expect(text).toMatch(/Tax\s+band/);
    expect(text).toMatch(/Grand\s+sum/);
  });
});

describe("a long VAT summary total label", () => {
  it("breaks inside its cell rather than printing on one line", async () => {
    const longLabel = "W".repeat(40);
    const text = await renderText({ vatSummaryTotalLabel: longLabel });

    // on one line it would run far past the 60pt rate column
    expect(text).not.toContain(longLabel);
    expect(text.replace(/[\s-]/g, "")).toContain(longLabel);
  });
});

describe("the issue date and signature captions", () => {
  it("prints typed wording in the default template", async () => {
    const text = await renderText({
      dateOfIssueLabel: "Invoice date",
      personAuthorizedToReceiveLabel: "Accepted by",
      personAuthorizedToIssueLabel: "Authorized signature",
    });

    expect(text).toMatch(/Invoice\s+date\s*:/);
    expect(text).toMatch(/Accepted\s+by/);
    expect(text).toMatch(/Authorized\s+signature/);
    expect(text).not.toContain("Date of issue");
    expect(text).not.toContain("Person authorized");
  });

  it("prints a typed issue date label in the Stripe template", async () => {
    const text = await renderText({
      template: "stripe",
      dateOfIssueLabel: "Invoice date",
    });

    expect(text).toMatch(/Invoice\s+date/);
    expect(text).not.toContain("Date of issue");
  });
});

describe("the seller's bank labels", () => {
  it("prints the language's labels when none was typed", async () => {
    const text = await renderBankText({ template: "default" });

    expect(text).toMatch(/Account\s+Number\s+-/);
    expect(text).toMatch(/SWIFT\/BIC\s+number\s*:/);
  });

  it("prints typed labels in the default template", async () => {
    const text = await renderBankText({
      template: "default",
      accountNumberLabelText: "IBAN",
      swiftBicLabelText: "BIC",
    });

    expect(text).toMatch(/IBAN\s+-/);
    expect(text).toMatch(/BIC\s*:/);
    expect(text).not.toContain("Account Number");
    expect(text).not.toContain("SWIFT/BIC");
  });

  it("prints typed labels in the Stripe template", async () => {
    const text = await renderBankText({
      template: "stripe",
      accountNumberLabelText: "IBAN",
      swiftBicLabelText: "Sort code",
    });

    expect(text).toMatch(/IBAN\s*:/);
    expect(text).toMatch(/Sort\s+code\s*:/);
    expect(text).not.toContain("Account Number");
    expect(text).not.toContain("SWIFT/BIC");
  });
});

/** The PDF's text with the seller's bank labels set; the bank details are shown. */
async function renderBankText({
  template,
  accountNumberLabelText = "",
  swiftBicLabelText = "",
}: BankLabels) {
  return await renderPdfText({
    ...SERVER_PDF_MOCK_INVOICE_DATA,
    template,
    seller: {
      ...SERVER_PDF_MOCK_INVOICE_DATA.seller,
      accountNumberFieldIsVisible: true,
      swiftBicFieldIsVisible: true,
      accountNumberLabelText,
      swiftBicLabelText,
    },
  });
}

/**
 * The PDF's text, rendered with the invoice's own template. The server renderer only knows
 * the default template, so the Stripe one is rendered directly.
 */
async function renderPdfText(invoiceData: InvoiceData) {
  const buffer =
    invoiceData.template === "stripe"
      ? await renderToBuffer(
          <StripeInvoicePdfTemplate invoiceData={invoiceData} />,
        )
      : await renderInvoicePdfBuffer({ invoiceData });

  return await extractPdfText(buffer);
}

async function renderText({ template = "default", ...labels }: ColumnLabels) {
  return await renderPdfText({
    ...SERVER_PDF_MOCK_INVOICE_DATA,
    template,
    sellerHeadingLabel: "",
    buyerHeadingLabel: "",
    amountDueLabel: "",
    dueDateLabel: "",
    dateOfIssueLabel: "",
    personAuthorizedToReceiveLabel: "",
    personAuthorizedToIssueLabel: "",
    itemNumberColumnLabel: "",
    vatSummaryRateLabel: "",
    vatSummaryTotalLabel: "",
    nameColumnLabel: "",
    quantityColumnLabel: "",
    unitColumnLabel: "",
    unitPriceColumnLabel: "",
    netAmountColumnLabel: "",
    vatAmountColumnLabel: "",
    grossAmountColumnLabel: "",
    ...labels,
  });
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
  /** A typed label for the issue date. */
  dateOfIssueLabel?: string;
  /** A typed caption under the "received by" signature line. */
  personAuthorizedToReceiveLabel?: string;
  /** A typed caption under the "issued by" signature line. */
  personAuthorizedToIssueLabel?: string;
  /** A typed number column heading. */
  itemNumberColumnLabel?: string;
  /** A typed heading over the VAT summary's rates. */
  vatSummaryRateLabel?: string;
  /** A typed label for the VAT summary's last row. */
  vatSummaryTotalLabel?: string;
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
  /** A typed label for the default template's "Amount in words" line. */
  amountInWordsLabel?: string;
  /** Whether the default template prints its "Paid" line. */
  paidRowIsVisible?: boolean;
  /** Whether the default template prints its "Left to pay" line. */
  leftToPayRowIsVisible?: boolean;
}

interface BankLabels {
  /** The template to render. */
  template: "default" | "stripe";
  /** The seller's typed account number label; empty prints the default. */
  accountNumberLabelText?: string;
  /** The seller's typed SWIFT/BIC label; empty prints the default. */
  swiftBicLabelText?: string;
}
