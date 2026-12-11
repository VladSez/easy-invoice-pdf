import { Text, View } from "@react-pdf/renderer/lib/react-pdf.browser";

import { type InvoiceData, resolveNumberFormatLocale } from "@/app/schema";

import type { PDF_DEFAULT_TEMPLATE_STYLES } from ".";
import { formatAmountChunks } from "../../../utils/format-amount";
import { getAmountColumnLabels } from "../../../utils/item-column-labels";
import { getPdfLabel } from "../../../utils/pdf-labels";
import {
  CELL_HYPHENATION_PENALTY,
  hyphenateCellWord,
} from "../common/hyphenate-cell-word";
import { WrappableAmount } from "../common/wrappable-amount";

/**
 * The rate column is pinned at 60pt, under the 66.9pt a quarter of this table comes to
 * (`invoice-body.tsx` gives it half of the 535.3pt A4 content width), and far more than the
 * `20%`, the `NP` and the six-letter word for "Total" it has to hold. Points rather than a
 * percentage, so that the three money columns absorb every bit of width this one does not
 * need, and keep absorbing it if the table is ever widened.
 *
 * Those three take what is left, a third each -- 69.2pt against the 66.9pt an equal quarter
 * gave them, which is the margin by which an amount stays on one line here.
 */
const VAT_RATE_COLUMN_WIDTH = { width: 60 } as const;
const VAT_AMOUNT_COLUMN_WIDTH = { flex: 1 } as const;

export function InvoiceVATSummaryTable({
  invoiceData,
  invoiceTotalChunks,
  styles,
}: {
  invoiceData: InvoiceData;
  /** The invoice total, cut at its thousands boundaries -- see `formatAmountChunks`. */
  invoiceTotalChunks: string[];
  styles: typeof PDF_DEFAULT_TEMPLATE_STYLES;
}) {
  const numberFormatLocale = resolveNumberFormatLocale(invoiceData);
  // the user's own heading and total row label, or the language's ("VAT rate", "Total")
  const vatRateColumnLabel = getPdfLabel({
    invoiceData,
    label: "vatSummaryRate",
  });
  const totalRowLabel = getPdfLabel({ invoiceData, label: "vatSummaryTotal" });
  // each amount's heading is the user's own, or the language's short one ("Net", "Gross")
  const netColumnLabel = getAmountColumnLabels({
    invoiceData,
    column: "net",
  }).vatSummary;

  const vatColumnLabel = getAmountColumnLabels({
    invoiceData,
    column: "vat",
  }).vatSummary;

  const preTaxColumnLabel = getAmountColumnLabels({
    invoiceData,
    column: "gross",
  }).vatSummary;

  const sortedItems = [...(invoiceData?.items ?? [])].sort((a, b) => {
    // Handle cases where either value is a string (NP or OO)
    const isAString = Number.isNaN(Number(a.vat));
    const isBString = Number.isNaN(Number(b.vat));

    if (
      isAString &&
      isBString &&
      typeof a.vat === "string" &&
      typeof b.vat === "string"
    ) {
      return a.vat.localeCompare(b.vat);
    }

    if (isAString) return 1; // Strings go last
    if (isBString) return -1; // Strings go last

    // Both are numbers, sort descending
    return Number(b.vat) - Number(a.vat);
  });

  const totalNetAmount = sortedItems.reduce((acc, item) => {
    return acc + item.netAmount;
  }, 0);
  const totalNetAmountChunks = formatAmountChunks({
    amount: totalNetAmount,
    numberFormatLocale,
  });

  const totalVATAmount = sortedItems.reduce((acc, item) => {
    return acc + item.vatAmount;
  }, 0);
  const totalVatAmountChunks = formatAmountChunks({
    amount: totalVATAmount,
    numberFormatLocale,
  });

  return (
    <View style={[styles.table, { width: "100%" }]}>
      {/*
      START: Table header row (top of the VAT summary table)
      */}
      <View style={[styles.tableRow, { borderTopWidth: 1 }]} fixed>
        <View style={[styles.tableCol, VAT_RATE_COLUMN_WIDTH]}>
          <Text
            style={styles.tableCellBold}
            hyphenationCallback={hyphenateCellWord}
            hyphenationPenalty={CELL_HYPHENATION_PENALTY}
          >
            {vatRateColumnLabel}
          </Text>
        </View>
        <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
          <Text
            style={styles.tableCellBold}
            hyphenationCallback={hyphenateCellWord}
            hyphenationPenalty={CELL_HYPHENATION_PENALTY}
          >
            {netColumnLabel}
          </Text>
        </View>
        <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
          <Text
            style={styles.tableCellBold}
            hyphenationCallback={hyphenateCellWord}
            hyphenationPenalty={CELL_HYPHENATION_PENALTY}
          >
            {vatColumnLabel}
          </Text>
        </View>
        <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
          <Text
            style={styles.tableCellBold}
            hyphenationCallback={hyphenateCellWord}
            hyphenationPenalty={CELL_HYPHENATION_PENALTY}
          >
            {preTaxColumnLabel}
          </Text>
        </View>
      </View>
      {/*
      END: Table header row
      */}

      {/*
      START: Table body rows
      */}
      {sortedItems?.map((item, index) => {
        const netAmountChunks = formatAmountChunks({
          amount: item.netAmount,
          numberFormatLocale,
        });

        const preTaxAmountChunks = formatAmountChunks({
          amount: item.preTaxAmount,
          numberFormatLocale,
        });

        const vatAmountChunks = formatAmountChunks({
          amount: item.vatAmount,
          numberFormatLocale,
        });

        // Table row start
        return (
          <View
            style={styles.tableRow}
            key={index}
            wrap={false}
            minPresenceAhead={30}
          >
            {/* VAT rate */}
            <View style={[styles.tableCol, VAT_RATE_COLUMN_WIDTH]}>
              <Text
                style={[
                  styles.tableCell,
                  { textAlign: "right", marginRight: 2 },
                ]}
              >
                {Number.isNaN(Number(item.vat)) ? item.vat : `${item.vat}%`}
              </Text>
            </View>
            {/* Net */}
            <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
              <WrappableAmount
                chunks={netAmountChunks}
                style={[
                  styles.tableCell,
                  { textAlign: "right", marginRight: 2 },
                ]}
              />
            </View>
            {/* VAT */}
            <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
              <WrappableAmount
                chunks={vatAmountChunks}
                style={[
                  styles.tableCell,
                  { textAlign: "right", marginRight: 2 },
                ]}
              />
            </View>
            {/* Pre-tax */}
            <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
              <WrappableAmount
                chunks={preTaxAmountChunks}
                style={[
                  styles.tableCell,
                  { textAlign: "right", marginRight: 2 },
                ]}
              />
            </View>
          </View>
        );
      })}
      {/*
      END: Table body rows
      */}

      {/*
      START: Total row (bottom of the VAT summary table)
      */}
      <View style={styles.tableRow}>
        <View style={[styles.tableCol, VAT_RATE_COLUMN_WIDTH]}>
          {/* a typed label can be far longer than "Total", so it breaks like the
              headings rather than running out of the 60pt cell */}
          <Text
            style={[styles.tableCell, { textAlign: "right", marginRight: 2 }]}
            hyphenationCallback={hyphenateCellWord}
            hyphenationPenalty={CELL_HYPHENATION_PENALTY}
          >
            {totalRowLabel}
          </Text>
        </View>
        {/* Net */}
        <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
          <WrappableAmount
            chunks={totalNetAmountChunks}
            style={[styles.tableCell, { textAlign: "right", marginRight: 2 }]}
          />
        </View>
        {/* VAT */}
        <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
          <WrappableAmount
            chunks={totalVatAmountChunks}
            style={[styles.tableCell, { textAlign: "right", marginRight: 2 }]}
          />
        </View>
        {/* Pre-tax */}
        <View style={[styles.tableCol, VAT_AMOUNT_COLUMN_WIDTH]}>
          <WrappableAmount
            chunks={invoiceTotalChunks}
            style={[styles.tableCell, { textAlign: "right", marginRight: 2 }]}
          />
        </View>
      </View>
      {/*
      END: Total row
      */}
    </View>
  );
}
