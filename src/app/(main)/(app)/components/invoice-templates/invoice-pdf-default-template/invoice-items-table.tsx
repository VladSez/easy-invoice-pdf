import { Text, View } from "@react-pdf/renderer/lib/react-pdf.browser";

import { INVOICE_PDF_TRANSLATIONS } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import { type InvoiceData, resolveNumberFormatLocale } from "@/app/schema";

import type { PDF_DEFAULT_TEMPLATE_STYLES } from ".";
import { getCustomColumnsInPdf } from "../../../utils/custom-column";
import { formatAmountChunks } from "../../../utils/format-amount";
import {
  getAmountColumnLabels,
  getFieldColumnLabel,
} from "../../../utils/item-column-labels";
import {
  formatDiscountPercent,
  hasAnyItemDiscount,
  hasItemDiscount,
} from "../../../utils/item-discount";
import { getPdfLabel } from "../../../utils/pdf-labels";
import {
  CELL_HYPHENATION_PENALTY,
  hyphenateCellWord,
} from "../common/hyphenate-cell-word";
import { WrappableAmount } from "../common/wrappable-amount";

export function InvoiceItemsTable({
  invoiceData,
  formattedInvoiceTotal,
  styles,
}: {
  invoiceData: InvoiceData;
  formattedInvoiceTotal: string;
  styles: typeof PDF_DEFAULT_TEMPLATE_STYLES;
}) {
  const language = invoiceData.language;
  const numberFormatLocale = resolveNumberFormatLocale(invoiceData);
  const t = INVOICE_PDF_TRANSLATIONS[language];

  // we need to check only the first row, because all next rows are the same
  const isInvoiceItemNumberVisible =
    invoiceData.items[0].invoiceItemNumberIsVisible;
  const isNameFieldVisible = invoiceData.items[0].nameFieldIsVisible;
  // on in the form is not enough: a custom column prints once it has a name or a value
  const customColumns = getCustomColumnsInPdf(invoiceData);
  const isAmountFieldVisible = invoiceData.items[0].amountFieldIsVisible;
  const isUnitFieldVisible = invoiceData.items[0].unitFieldIsVisible;
  const isNetPriceFieldVisible = invoiceData.items[0].netPriceFieldIsVisible;
  const isVATFieldVisible = invoiceData.items[0].vatFieldIsVisible;
  const isNetAmountFieldVisible = invoiceData.items[0].netAmountFieldIsVisible;
  const isVATAmountFieldVisible = invoiceData.items[0].vatAmountFieldIsVisible;
  const isPreTaxAmountFieldVisible =
    invoiceData.items[0].preTaxAmountFieldIsVisible;
  // the discount column only earns its width when some item actually has a discount
  const hasDiscountColumn = hasAnyItemDiscount(invoiceData.items);

  // the name column has width to spare, so it pays for the discount column, rather than
  // the narrow numeric columns whose headers would start to hyphenate ("Cantid-ad")
  // A named custom column (a project code, a SKU...) is wider than the short GTU codes
  // the first column was made for, so words like "Project" don't break mid-word. The width
  // comes out of the item name, like the discount column's, so no amount column narrows,
  // down to the narrowest name one named column with a discount leaves; past that, every
  // column gives a little. An unnamed column keeps its old width, so older invoices print
  // exactly as before.
  const namedCustomColumnCount = customColumns.filter((column) => {
    return Boolean(column.label);
  }).length;
  const baseNameFlex = hasDiscountColumn
    ? styles.colNameWithDiscount.flex
    : styles.colName.flex;
  const namedColumnExtraFlex = styles.colCustomNamed.flex - styles.colGTU.flex;
  // the narrowest name one named column leaves next to a discount
  const minNameFlex = styles.colNameWithDiscount.flex - namedColumnExtraFlex;
  const customColumnsNameFlex =
    namedCustomColumnCount > 0
      ? Math.max(
          baseNameFlex - namedCustomColumnCount * namedColumnExtraFlex,
          Math.min(baseNameFlex, minNameFlex),
        )
      : baseNameFlex;

  // the number column is only wide enough for "No" and "lp."; a heading the user typed
  // ("Pos.", "Item") gets room so it doesn't hyphenate letter by letter, again out of the
  // item name. An untouched heading keeps the old width.
  const isNumberColumnRenamed =
    isInvoiceItemNumberVisible &&
    (invoiceData.itemNumberColumnLabel?.trim() ?? "") !== "";
  const numberColumnStyle = isNumberColumnRenamed
    ? styles.colNoRenamed
    : styles.colNo;
  const nameFlex = isNumberColumnRenamed
    ? customColumnsNameFlex - (styles.colNoRenamed.flex - styles.colNo.flex)
    : customColumnsNameFlex;
  const nameColumnStyle = [
    hasDiscountColumn ? styles.colNameWithDiscount : styles.colName,
    nameFlex === baseNameFlex ? {} : { flex: nameFlex },
  ];

  /**
   * Custom tax label text i.e. "VAT", "Sales Tax", "IVA", "GST", etc.
   */
  const taxLabelText = invoiceData.taxLabelText || "VAT";

  /**
   * Column labels
   */
  // each amount's heading is the user's own, or the language's
  const vatAmountColumnLabel = getAmountColumnLabels({
    invoiceData,
    column: "vat",
  }).itemsTable;
  // the user's own headings, or this template's in the PDF language
  const defaultTemplateData = { ...invoiceData, template: "default" } as const;
  const nameColumnLabel = getFieldColumnLabel({
    invoiceData: defaultTemplateData,
    column: "name",
  });
  const quantityColumnLabel = getFieldColumnLabel({
    invoiceData: defaultTemplateData,
    column: "quantity",
  });
  const unitColumnLabel = getFieldColumnLabel({
    invoiceData: defaultTemplateData,
    column: "unit",
  });
  const netPriceColumnLabel = getFieldColumnLabel({
    invoiceData: defaultTemplateData,
    column: "unitPrice",
  });
  const netAmountColumnLabel = getAmountColumnLabels({
    invoiceData,
    column: "net",
  }).itemsTable;

  const preTaxAmountColumnLabel = getAmountColumnLabels({
    invoiceData,
    column: "gross",
  }).itemsTable;

  return (
    <View style={{ marginTop: 14 }}>
      <View style={styles.table}>
        {/*
          START: Table header row with columns
        */}
        {/* Every header wraps at spaces and syllables, and breaks a long syllable or a
            code between characters, so a narrow column neither overflows nor splits a
            short word ("o-f"), see `hyphenateCellWord` */}
        <View style={[styles.tableRow, { borderTopWidth: 1 }]} fixed>
          {/* Number column */}
          {isInvoiceItemNumberVisible ? (
            <View style={[styles.tableCol, numberColumnStyle, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {getPdfLabel({ invoiceData, label: "itemNumber" })}
              </Text>
            </View>
          ) : null}

          {/* Name of goods/service column */}
          {isNameFieldVisible ? (
            <View style={[styles.tableCol, ...nameColumnStyle, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {nameColumnLabel}
              </Text>
            </View>
          ) : null}

          {/* Custom columns: the name the user gave each. The first one, unnamed, prints
              "Type of GTU", which it was before it could be named, so older invoices keep
              their header; a later one, unnamed, prints no header */}
          {customColumns.map((column) => {
            return (
              <View
                key={column.position}
                style={[
                  styles.tableCol,
                  column.label ? styles.colCustomNamed : styles.colGTU,
                  styles.center,
                ]}
              >
                <Text
                  style={styles.tableCellBold}
                  hyphenationCallback={hyphenateCellWord}
                  hyphenationPenalty={CELL_HYPHENATION_PENALTY}
                >
                  {column.label ||
                    (column.position === 0
                      ? t.invoiceItemsTable.typeOfGTU
                      : "")}
                </Text>
              </View>
            );
          })}

          {/* Amount column */}
          {isAmountFieldVisible ? (
            <View style={[styles.tableCol, styles.colAmount, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {quantityColumnLabel}
              </Text>
            </View>
          ) : null}

          {/* Unit column */}
          {isUnitFieldVisible ? (
            <View style={[styles.tableCol, styles.colUnit, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {unitColumnLabel}
              </Text>
            </View>
          ) : null}

          {/* Net price column */}
          {isNetPriceFieldVisible ? (
            <View style={[styles.tableCol, styles.colNetPrice, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {netPriceColumnLabel}
              </Text>
            </View>
          ) : null}

          {/* Discount column */}
          {hasDiscountColumn ? (
            <View style={[styles.tableCol, styles.colDiscount, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {t.invoiceItemsTable.discount}
              </Text>
            </View>
          ) : null}

          {/* VAT column */}
          {isVATFieldVisible ? (
            <View style={[styles.tableCol, styles.colVAT, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {taxLabelText}
              </Text>
            </View>
          ) : null}

          {/* Net amount column */}
          {isNetAmountFieldVisible ? (
            <View style={[styles.tableCol, styles.colNetAmount, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {netAmountColumnLabel}
              </Text>
            </View>
          ) : null}

          {/* VAT amount column */}
          {isVATAmountFieldVisible ? (
            <View style={[styles.tableCol, styles.colVATAmount, styles.center]}>
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {vatAmountColumnLabel}
              </Text>
            </View>
          ) : null}

          {/* Pre-tax amount column */}
          {isPreTaxAmountFieldVisible ? (
            <View
              style={[styles.tableCol, styles.colPreTaxAmount, styles.center]}
            >
              <Text
                style={styles.tableCellBold}
                hyphenationCallback={hyphenateCellWord}
                hyphenationPenalty={CELL_HYPHENATION_PENALTY}
              >
                {preTaxAmountColumnLabel}
              </Text>
            </View>
          ) : null}
        </View>
        {/*
            END: Table header columns
        */}

        {/*
          START: Table body rows
        */}
        {invoiceData?.items.map((item, index) => {
          // The quantity column is not money: it carries no forced decimals and allows three
          const amountChunks = formatAmountChunks({
            amount: item.amount,
            numberFormatLocale,
            minimumFractionDigits: 0,
            maximumFractionDigits: 3,
          });

          const netPriceChunks = formatAmountChunks({
            amount: item.netPrice,
            numberFormatLocale,
          });

          const netAmountChunks = formatAmountChunks({
            amount: item.netAmount,
            numberFormatLocale,
          });

          const vatAmountChunks = formatAmountChunks({
            amount: item.vatAmount,
            numberFormatLocale,
          });

          const preTaxAmountChunks = formatAmountChunks({
            amount: item.preTaxAmount,
            numberFormatLocale,
          });

          const itemHasDiscount = hasItemDiscount(item);

          const formattedDiscountPercent = formatDiscountPercent({
            value: item.discountValue,
            numberFormatLocale,
          });

          // a percentage reads as itself, a fixed discount as the money it takes off the line
          const discountChunks =
            item.discountType === "percentage"
              ? [formattedDiscountPercent]
              : formatAmountChunks({
                  amount: item.discountAmount,
                  numberFormatLocale,
                });

          const customDiscountLabel = item.discountLabel?.trim();

          // the column carries the number, the name cell says what the discount is for
          const discountNote = itemHasDiscount ? customDiscountLabel : null;

          const formattedVat = Number.isNaN(Number(item.vat))
            ? item.vat
            : `${Number(item.vat)}%`;

          // Table row
          return (
            <View
              style={styles.tableRow}
              key={index}
              wrap={false}
              minPresenceAhead={60}
            >
              {/* Number */}
              {isInvoiceItemNumberVisible ? (
                <View style={[styles.tableCol, numberColumnStyle]}>
                  <Text style={styles.tableCell}>{index + 1}.</Text>
                </View>
              ) : null}

              {/* Name of goods/service */}
              {isNameFieldVisible ? (
                <View style={[styles.tableCol, ...nameColumnStyle]}>
                  <Text
                    style={[
                      styles.tableCell,
                      { textAlign: "left", marginLeft: 2, marginRight: 2 },
                    ]}
                  >
                    {item.name}
                  </Text>
                  {discountNote ? (
                    <Text
                      style={[
                        styles.tableCell,
                        styles.fontSize7,
                        {
                          textAlign: "left",
                          marginLeft: 2,
                          marginRight: 2,
                          marginTop: 0,
                          color: "#555",
                        },
                      ]}
                    >
                      {discountNote}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {/* Custom columns */}
              {customColumns.map((column) => {
                return (
                  <View
                    key={column.position}
                    style={[
                      styles.tableCol,
                      column.label ? styles.colCustomNamed : styles.colGTU,
                    ]}
                  >
                    {/* a long code wraps inside its cell, see `hyphenateCellWord` */}
                    {/* a little room each side, so wrapped text doesn't touch the borders */}
                    <Text
                      style={[
                        styles.tableCell,
                        { marginLeft: 3, marginRight: 3 },
                      ]}
                      hyphenationCallback={hyphenateCellWord}
                      hyphenationPenalty={CELL_HYPHENATION_PENALTY}
                    >
                      {column.values[index]}
                    </Text>
                  </View>
                );
              })}

              {/* Amount */}
              {isAmountFieldVisible ? (
                <View style={[styles.tableCol, styles.colAmount]}>
                  <WrappableAmount
                    chunks={amountChunks}
                    style={[
                      styles.tableCell,
                      { textAlign: "right", marginRight: 2 },
                    ]}
                  />
                </View>
              ) : null}

              {/* Unit */}
              {isUnitFieldVisible ? (
                <View style={[styles.tableCol, styles.colUnit]}>
                  <Text style={[styles.tableCell, { textAlign: "center" }]}>
                    {item.unit}
                  </Text>
                </View>
              ) : null}

              {/* Net price */}
              {isNetPriceFieldVisible ? (
                <View style={[styles.tableCol, styles.colNetPrice]}>
                  <WrappableAmount
                    chunks={netPriceChunks}
                    style={[
                      styles.tableCell,
                      { textAlign: "right", marginRight: 2 },
                    ]}
                  />
                </View>
              ) : null}

              {/* Discount */}
              {hasDiscountColumn ? (
                <View style={[styles.tableCol, styles.colDiscount]}>
                  {itemHasDiscount ? (
                    <WrappableAmount
                      chunks={discountChunks}
                      style={[
                        styles.tableCell,
                        { textAlign: "right", marginRight: 2 },
                      ]}
                    />
                  ) : null}
                </View>
              ) : null}

              {/* VAT */}
              {isVATFieldVisible ? (
                <View
                  style={[
                    styles.tableCol,
                    styles.colVAT,
                    { textAlign: "center" },
                  ]}
                >
                  <Text style={styles.tableCell}>
                    {String(formattedVat).split("")}
                  </Text>
                </View>
              ) : null}

              {/* Net amount */}
              {isNetAmountFieldVisible ? (
                <View style={[styles.tableCol, styles.colNetAmount]}>
                  <WrappableAmount
                    chunks={netAmountChunks}
                    style={[
                      styles.tableCell,
                      { textAlign: "right", marginRight: 2 },
                    ]}
                  />
                </View>
              ) : null}

              {/* VAT amount */}
              {isVATAmountFieldVisible ? (
                <View style={[styles.tableCol, styles.colVATAmount]}>
                  <WrappableAmount
                    chunks={vatAmountChunks}
                    style={[
                      styles.tableCell,
                      { textAlign: "right", marginRight: 2 },
                    ]}
                  />
                </View>
              ) : null}

              {/* Pre-tax amount */}
              {isPreTaxAmountFieldVisible ? (
                <View style={[styles.tableCol, styles.colPreTaxAmount]}>
                  <WrappableAmount
                    chunks={preTaxAmountChunks}
                    style={[
                      styles.tableCell,
                      { textAlign: "right", marginRight: 2 },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
        {/*
          END: Table body rows
        */}

        {/*
          START: Table footer
        */}
        <View style={styles.tableRow} wrap={false} minPresenceAhead={60}>
          {/* This section renders the table footer row that displays the total/sum for the invoice,
          with the first nine columns as empty.
          View components serving as placeholders to align the sum to the final column. */}
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>
          <View style={[styles.tableCol, { borderRightWidth: 0 }]}></View>

          {/* The last cell spans the remaining width and contains the sum label and value */}
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text
              style={[
                styles.tableCell,
                {
                  marginTop: 2,
                  marginBottom: 2,
                  textAlign: "right",
                  marginRight: 5,
                },
              ]}
            >
              {/* Renders the sum label (e.g., "Total:") followed by the formatted total */}
              {t.invoiceItemsTable.sum}:{" "}
              <Text style={[styles.boldText, styles.fontSize8]}>
                {formattedInvoiceTotal}
              </Text>
            </Text>
          </View>
        </View>
        {/*
          END: Table footer row
        */}
      </View>
    </View>
  );
}
