import type { InvoiceData } from "@/app/schema";

import { SOFT_HYPHEN } from "../components/invoice-templates/common/hyphenate-cell-word";
import { INVOICE_PDF_TRANSLATIONS } from "../pdf-i18n-translations/pdf-translations";

/**
 * The headings the default template prints over one of an item's amounts (net, tax or
 * gross): the items table's column and the VAT summary's column. A heading the user typed
 * replaces both; with none, each keeps its own translation, a full one in the items table
 * ("Gross amount") and a short one in the summary ("Gross"), so an untouched invoice stays
 * translated.
 */
export function getAmountColumnLabels({
  invoiceData,
  column,
}: GetAmountColumnLabelsArgs): AmountColumnLabels {
  const customLabel =
    invoiceData[AMOUNT_COLUMN_LABEL_FIELDS[column]]?.trim() ?? "";

  if (customLabel) {
    return { itemsTable: customLabel, vatSummary: customLabel };
  }

  const t = INVOICE_PDF_TRANSLATIONS[invoiceData.language];
  const customTaxLabel = invoiceData.taxLabelText || "VAT";

  switch (column) {
    case "net": {
      return {
        itemsTable: t.invoiceItemsTable.netAmount({ customTaxLabel }),
        vatSummary: t.vatSummaryTable.net({ customTaxLabel }),
      };
    }
    case "vat": {
      return {
        itemsTable: t.invoiceItemsTable.vatAmount({ customTaxLabel }),
        // the summary names its tax column by the tax label alone ("VAT", "GST")
        vatSummary: customTaxLabel,
      };
    }
    case "gross": {
      return {
        itemsTable: t.invoiceItemsTable.preTaxAmount({ customTaxLabel }),
        vatSummary: t.vatSummaryTable.preTax({ customTaxLabel }),
      };
    }
  }
}

/**
 * The items table's default heading for a column as plain text, for the form to show what
 * an empty heading prints: the catalog's break marks and line breaks only matter in the PDF.
 */
export function getDefaultAmountColumnLabel({
  invoiceData,
  column,
}: GetDefaultAmountColumnLabelArgs) {
  const { itemsTable } = getAmountColumnLabels({
    invoiceData: {
      ...invoiceData,
      netAmountColumnLabel: "",
      vatAmountColumnLabel: "",
      grossAmountColumnLabel: "",
    },
    column,
  });

  return itemsTable.split(SOFT_HYPHEN).join("").replace(/\s+/g, " ").trim();
}

/** The invoice field that holds each amount column's typed heading. */
export const AMOUNT_COLUMN_LABEL_FIELDS = {
  net: "netAmountColumnLabel",
  vat: "vatAmountColumnLabel",
  gross: "grossAmountColumnLabel",
} as const satisfies Record<string, keyof InvoiceData>;

/** One of the three amounts each item ends with. */
export type AmountColumn = keyof typeof AMOUNT_COLUMN_LABEL_FIELDS;

type AmountColumnLabelData = Pick<
  InvoiceData,
  | "language"
  | "taxLabelText"
  | "netAmountColumnLabel"
  | "vatAmountColumnLabel"
  | "grossAmountColumnLabel"
>;

interface GetAmountColumnLabelsArgs {
  /** The invoice's language, tax label and typed headings. */
  invoiceData: AmountColumnLabelData;
  /** Which amount's headings to resolve. */
  column: AmountColumn;
}

interface GetDefaultAmountColumnLabelArgs {
  /** The invoice's language and tax label; any typed heading is ignored. */
  invoiceData: Pick<InvoiceData, "language" | "taxLabelText">;
  /** Which amount's default heading to describe. */
  column: AmountColumn;
}

interface AmountColumnLabels {
  /** The items table's column heading. */
  itemsTable: string;
  /** The VAT summary table's column heading. */
  vatSummary: string;
}
