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
  const customLabel = getTypedLabel({ invoiceData, column });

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
 * The Stripe template's heading over its "Amount" column, which holds each item's gross
 * amount: the user's typed gross heading, or the template's own in the PDF language.
 */
export function getStripeAmountColumnLabel({
  invoiceData,
}: GetStripeAmountColumnLabelArgs) {
  const customLabel = getTypedLabel({ invoiceData, column: "gross" });

  return (
    customLabel || INVOICE_PDF_TRANSLATIONS[invoiceData.language].stripe.amount
  );
}

/**
 * The items table's heading over an item's name, quantity, unit or unit price, in the
 * invoice's template: the user's typed heading, or the template's own in the PDF language
 * ("Name of goods/service" in the default template, "Description" in the Stripe one).
 */
export function getFieldColumnLabel({
  invoiceData,
  column,
}: GetFieldColumnLabelArgs) {
  const customLabel = getTypedLabel({ invoiceData, column });

  if (customLabel) {
    return customLabel;
  }

  const t = INVOICE_PDF_TRANSLATIONS[invoiceData.language];
  const customTaxLabel = invoiceData.taxLabelText || "VAT";
  const isStripe = invoiceData.template === "stripe";

  switch (column) {
    case "name": {
      return isStripe
        ? t.stripe.description
        : t.invoiceItemsTable.nameOfGoodsService;
    }
    case "quantity": {
      return isStripe ? t.stripe.qty : t.invoiceItemsTable.amount;
    }
    case "unit": {
      return isStripe ? t.stripe.unit : t.invoiceItemsTable.unit;
    }
    case "unitPrice": {
      return isStripe
        ? t.stripe.unitPrice
        : t.invoiceItemsTable.netPrice({ customTaxLabel });
    }
  }
}

/**
 * The items table's default heading for a column as plain text, for the form to show what
 * an empty heading prints: the catalog's break marks and line breaks only matter in the PDF.
 */
export function getDefaultItemColumnLabel({
  invoiceData,
  column,
}: GetDefaultItemColumnLabelArgs) {
  const untypedInvoiceData = {
    ...invoiceData,
    ...NO_TYPED_LABELS,
  };

  const label = isAmountColumn(column)
    ? getDefaultAmountColumnLabel({ invoiceData: untypedInvoiceData, column })
    : getFieldColumnLabel({ invoiceData: untypedInvoiceData, column });

  return label.split(SOFT_HYPHEN).join("").replace(/\s+/g, " ").trim();
}

/** An amount column's heading in the invoice's template, when nothing was typed. */
function getDefaultAmountColumnLabel({
  invoiceData,
  column,
}: GetDefaultAmountColumnLabelArgs) {
  // the Stripe template prints the gross amount alone, under its own "Amount"
  if (invoiceData.template === "stripe" && column === "gross") {
    return getStripeAmountColumnLabel({ invoiceData });
  }

  return getAmountColumnLabels({ invoiceData, column }).itemsTable;
}

/** Whether a column is one of the three amounts, which the VAT summary also heads. */
export function isAmountColumn(column: ItemColumn): column is AmountColumn {
  return column === "net" || column === "vat" || column === "gross";
}

/** A column's typed heading, trimmed; empty when none was typed. */
function getTypedLabel({ invoiceData, column }: GetTypedLabelArgs) {
  return invoiceData[ITEM_COLUMN_LABEL_FIELDS[column]]?.trim() ?? "";
}

/** The invoice field that holds each item column's typed heading. */
export const ITEM_COLUMN_LABEL_FIELDS = {
  name: "nameColumnLabel",
  quantity: "quantityColumnLabel",
  unit: "unitColumnLabel",
  unitPrice: "unitPriceColumnLabel",
  net: "netAmountColumnLabel",
  vat: "vatAmountColumnLabel",
  gross: "grossAmountColumnLabel",
} as const satisfies Record<string, keyof InvoiceData>;

const NO_TYPED_LABELS = {
  nameColumnLabel: "",
  quantityColumnLabel: "",
  unitColumnLabel: "",
  unitPriceColumnLabel: "",
  netAmountColumnLabel: "",
  vatAmountColumnLabel: "",
  grossAmountColumnLabel: "",
} as const satisfies Record<
  (typeof ITEM_COLUMN_LABEL_FIELDS)[ItemColumn],
  string
>;

/** An items table column whose heading can be renamed. */
export type ItemColumn = keyof typeof ITEM_COLUMN_LABEL_FIELDS;

/** One of the three amounts each item ends with. */
export type AmountColumn = Extract<ItemColumn, "net" | "vat" | "gross">;

/** The columns each item's own fields fill: name, quantity, unit and unit price. */
export type FieldColumn = Exclude<ItemColumn, AmountColumn>;

type ItemColumnLabelData = Pick<
  InvoiceData,
  "language" | "taxLabelText" | (typeof ITEM_COLUMN_LABEL_FIELDS)[ItemColumn]
>;

interface GetAmountColumnLabelsArgs {
  /** The invoice's language, tax label and typed headings. */
  invoiceData: Pick<
    InvoiceData,
    | "language"
    | "taxLabelText"
    | "netAmountColumnLabel"
    | "vatAmountColumnLabel"
    | "grossAmountColumnLabel"
  >;
  /** Which amount's headings to resolve. */
  column: AmountColumn;
}

interface GetFieldColumnLabelArgs {
  /** The invoice's language, template, tax label and typed headings. */
  invoiceData: Pick<
    InvoiceData,
    | "language"
    | "template"
    | "taxLabelText"
    | "nameColumnLabel"
    | "quantityColumnLabel"
    | "unitColumnLabel"
    | "unitPriceColumnLabel"
  >;
  /** Which column's heading to resolve. */
  column: FieldColumn;
}

interface GetStripeAmountColumnLabelArgs {
  /** The invoice's language and typed gross heading. */
  invoiceData: Pick<InvoiceData, "language"> &
    Partial<Pick<InvoiceData, "grossAmountColumnLabel">>;
}

interface GetDefaultAmountColumnLabelArgs {
  /** The invoice's language, template and tax label, with no typed headings. */
  invoiceData: Pick<
    InvoiceData,
    | "language"
    | "template"
    | "taxLabelText"
    | "netAmountColumnLabel"
    | "vatAmountColumnLabel"
    | "grossAmountColumnLabel"
  >;
  /** Which amount's default heading to describe. */
  column: AmountColumn;
}

interface GetTypedLabelArgs {
  /** The invoice's typed headings, any of which may be missing on older data. */
  invoiceData: Partial<ItemColumnLabelData>;
  /** Which column's typed heading to read. */
  column: ItemColumn;
}

interface GetDefaultItemColumnLabelArgs {
  /** The invoice's language, template and tax label; any typed heading is ignored. */
  invoiceData: Pick<InvoiceData, "language" | "template" | "taxLabelText">;
  /** Which column's default heading to describe. */
  column: ItemColumn;
}

interface AmountColumnLabels {
  /** The items table's column heading. */
  itemsTable: string;
  /** The VAT summary table's column heading. */
  vatSummary: string;
}
