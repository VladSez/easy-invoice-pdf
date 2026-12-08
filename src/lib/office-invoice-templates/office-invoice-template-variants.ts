/**
 * The downloadable Word and Excel invoice templates: one UK variant (VAT, pounds, A4)
 * and one US variant (sales tax, dollars, Letter) of each.
 *
 * The files are built by `build-invoice-xlsx.ts` and `build-invoice-docx.ts`, written to
 * `public/` by `scripts/generate-office-invoice-templates.ts`, and committed. Rebuild
 * them with `pnpm generate:office-templates` after changing anything here.
 */
export const OFFICE_INVOICE_TEMPLATE_VARIANTS = {
  uk: {
    id: "uk",
    currencyCode: "GBP",
    currencySymbol: "£",
    paper: "a4",
    dateFormat: "dd/mm/yyyy",
    tax: "vat",
    seller: [
      "[Your name or business name]",
      "[Street address]",
      "[Town and postcode]",
      "[Email]",
      "[VAT no., if VAT-registered]",
    ],
    buyer: [
      "[Client name]",
      "[Street address]",
      "[Town and postcode]",
      "[Email]",
    ],
    payment: ["[Account name]", "[Sort code: 00-00-00]", "[Account number]"],
  },
  us: {
    id: "us",
    currencyCode: "USD",
    currencySymbol: "$",
    paper: "letter",
    dateFormat: "mm/dd/yyyy",
    tax: "sales-tax",
    seller: [
      "[Your name or business name]",
      "[Street address]",
      "[City, State ZIP]",
      "[Email]",
      "[Phone]",
    ],
    buyer: [
      "[Client name]",
      "[Street address]",
      "[City, State ZIP]",
      "[Email]",
    ],
    payment: ["[Bank name]", "[Routing number (ACH)]", "[Account number]"],
  },
} as const satisfies Record<string, OfficeInvoiceTemplateVariant>;

export type OfficeInvoiceTemplateVariantId =
  keyof typeof OFFICE_INVOICE_TEMPLATE_VARIANTS;

/** Public paths of the files, linked from the landings' heroes. */
export const OFFICE_INVOICE_TEMPLATE_HREFS = {
  xlsx: {
    uk: "/invoice-templates/invoice-template-uk.xlsx",
    us: "/invoice-templates/invoice-template-us.xlsx",
  },
  docx: {
    uk: "/invoice-templates/invoice-template-uk.docx",
    us: "/invoice-templates/invoice-template-us.docx",
  },
} as const satisfies Record<
  "xlsx" | "docx",
  Record<OfficeInvoiceTemplateVariantId, `/${string}`>
>;

/** Where the files' credit line sends people. */
export const OFFICE_INVOICE_TEMPLATE_SITE_URL = "https://easyinvoicepdf.com/";

/** The credit both files carry, like the PDF's footer. */
export const OFFICE_INVOICE_TEMPLATE_CREDIT = "Made with easyinvoicepdf.com";

/** The line under the credit that points to the online generator. */
export const OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE = {
  xlsx: "Fill in invoices online and download a PDF at easyinvoicepdf.com",
  docx: "Want the totals added up for you? Fill in this invoice online at easyinvoicepdf.com",
} as const;

interface OfficeInvoiceTemplateVariant {
  id: string;
  currencyCode: string;
  currencySymbol: string;
  paper: "a4" | "letter";
  /** As Excel's number format spells it. */
  dateFormat: "dd/mm/yyyy" | "mm/dd/yyyy";
  /** `vat`: a rate and an amount on every line. `sales-tax`: one rate on the subtotal. */
  tax: "vat" | "sales-tax";
  /** Placeholder lines of the seller's block, in brackets for the reader to type over. */
  seller: readonly string[];
  buyer: readonly string[];
  payment: readonly string[];
}
