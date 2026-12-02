import type { InvoiceData } from "@/app/schema";

import { SOFT_HYPHEN } from "../components/invoice-templates/common/hyphenate-cell-word";
import { INVOICE_PDF_TRANSLATIONS } from "../pdf-i18n-translations/pdf-translations";

/**
 * The headings the default template prints over the gross amount (net + tax): the items
 * table's column and the VAT summary's column. A heading the user typed replaces both; with
 * none, each keeps its own translation, a full one in the items table ("Gross amount") and
 * a short one in the summary ("Gross"), so an untouched invoice stays translated.
 */
export function getGrossAmountColumnLabels(
  invoiceData: GrossAmountColumnLabelData,
): GrossAmountColumnLabels {
  const customLabel = invoiceData.grossAmountColumnLabel?.trim() ?? "";

  if (customLabel) {
    return { itemsTable: customLabel, vatSummary: customLabel };
  }

  const t = INVOICE_PDF_TRANSLATIONS[invoiceData.language];
  const customTaxLabel = invoiceData.taxLabelText || "VAT";

  return {
    itemsTable: t.invoiceItemsTable.preTaxAmount({ customTaxLabel }),
    vatSummary: t.vatSummaryTable.preTax({ customTaxLabel }),
  };
}

/**
 * The items table's default gross amount heading as plain text, for the form to show what
 * an empty heading prints: the catalog's break marks and line breaks only matter in the PDF.
 */
export function getDefaultGrossAmountColumnLabel(
  invoiceData: Pick<InvoiceData, "language" | "taxLabelText">,
) {
  const { itemsTable } = getGrossAmountColumnLabels({
    ...invoiceData,
    grossAmountColumnLabel: "",
  });

  return itemsTable.split(SOFT_HYPHEN).join("").replace(/\s+/g, " ").trim();
}

type GrossAmountColumnLabelData = Pick<
  InvoiceData,
  "language" | "taxLabelText" | "grossAmountColumnLabel"
>;

interface GrossAmountColumnLabels {
  /** The items table's column heading. */
  itemsTable: string;
  /** The VAT summary table's column heading. */
  vatSummary: string;
}
