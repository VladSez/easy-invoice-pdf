import {
  OFFICE_INVOICE_TEMPLATE_CREDIT,
  OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE,
  OFFICE_INVOICE_TEMPLATE_SITE_URL,
  OFFICE_INVOICE_TEMPLATE_VARIANTS,
  type OfficeInvoiceTemplateVariantId,
} from "./office-invoice-template-variants";
import { corePropertiesXml, escapeXml, zipOfficePackage } from "./office-zip";

/** The sheet's one tab. */
export const INVOICE_XLSX_SHEET_NAME = "Invoice";

/** First and last row of line items; the totals' ranges span exactly these. */
export const INVOICE_XLSX_ITEM_ROWS = { first: 15, last: 26 } as const;

/**
 * Build the Excel invoice template for one variant as `.xlsx` bytes.
 *
 * Hand-written SpreadsheetML rather than a library: the file is one small sheet, and
 * writing the XML keeps the formulas, styles and print setup exactly as Excel reads
 * them. The yellow cells are inputs; every amount after them is a formula, so the
 * sheet adds up as it's filled in. There are no cached results: `fullCalcOnLoad` makes
 * Excel compute them on open, and Sheets, Numbers and LibreOffice always do.
 */
export async function buildInvoiceXlsx(
  variantId: OfficeInvoiceTemplateVariantId,
): Promise<Uint8Array> {
  const sheet = buildInvoiceSheet(variantId);
  const variant = OFFICE_INVOICE_TEMPLATE_VARIANTS[variantId];

  return await zipOfficePackage({
    "[Content_Types].xml": CONTENT_TYPES_XML,
    "_rels/.rels": ROOT_RELS_XML,
    "docProps/core.xml": corePropertiesXml({
      title: `Invoice template (${variant.id.toUpperCase()})`,
      description: `${OFFICE_INVOICE_TEMPLATE_CREDIT}. ${OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.xlsx}.`,
    }),
    "docProps/app.xml": APP_XML,
    "xl/workbook.xml": workbookXml({ printArea: sheet.printArea }),
    "xl/_rels/workbook.xml.rels": WORKBOOK_RELS_XML,
    "xl/styles.xml": stylesXml({
      currencySymbol: variant.currencySymbol,
      dateFormat: variant.dateFormat,
    }),
    "xl/sharedStrings.xml": sheet.sharedStringsXml,
    "xl/worksheets/sheet1.xml": sheet.worksheetXml,
  });
}

/** The worksheet, its shared strings and its print area, for one variant. */
function buildInvoiceSheet(variantId: OfficeInvoiceTemplateVariantId) {
  const variant = OFFICE_INVOICE_TEMPLATE_VARIANTS[variantId];
  const isVat = variant.tax === "vat";
  const sheet = createSheet();
  const { first, last } = INVOICE_XLSX_ITEM_ROWS;

  // UK: Description · Qty · Net price · VAT % · VAT · Gross
  // US: Description · Qty · Unit price · Amount
  const columns = isVat
    ? [
        { header: "Description", width: 40 },
        { header: "Qty", width: 8 },
        { header: "Net price", width: 13 },
        { header: "VAT %", width: 9 },
        { header: "VAT", width: 12 },
        { header: "Gross", width: 15 },
      ]
    : [
        { header: "Description", width: 52 },
        { header: "Qty", width: 8 },
        { header: "Unit price", width: 16 },
        { header: "Amount", width: 16 },
      ];
  const lastCol = columnLetter(columns.length - 1);
  const labelCol = columnLetter(columns.length - 2);

  // header block
  sheet.set({ ref: "A1", text: "INVOICE", style: STYLE.title });
  sheet.rowHeight({ row: 1, height: 30 });
  sheet.set({ ref: `${labelCol}3`, text: "Invoice no.", style: STYLE.label });
  sheet.set({ ref: `${lastCol}3`, text: "[001]", style: STYLE.inputText });
  sheet.set({ ref: `${labelCol}4`, text: "Date of issue", style: STYLE.label });
  sheet.set({ ref: `${lastCol}4`, style: STYLE.inputDate });
  sheet.set({ ref: `${labelCol}5`, text: "Due date", style: STYLE.label });
  sheet.set({
    ref: `${lastCol}5`,
    formula: `IF(${lastCol}4="","",${lastCol}4+30)`,
    cachedText: "",
    style: STYLE.formulaDate,
  });

  // seller and buyer
  sheet.set({ ref: "A7", text: "From", style: STYLE.section });
  sheet.set({ ref: "C7", text: "Bill to", style: STYLE.section });
  variant.seller.forEach((line, index) => {
    sheet.set({ ref: `A${8 + index}`, text: line, style: STYLE.inputText });
  });
  variant.buyer.forEach((line, index) => {
    const row = 8 + index;

    sheet.set({ ref: `C${row}`, text: line, style: STYLE.inputText });
    for (let col = 3; col < columns.length; col++) {
      sheet.set({ ref: `${columnLetter(col)}${row}`, style: STYLE.inputText });
    }
    sheet.merge(`C${row}:${lastCol}${row}`);
  });

  // line items
  columns.forEach((column, index) => {
    sheet.set({
      ref: `${columnLetter(index)}14`,
      text: column.header,
      style: index === 0 ? STYLE.headerLeft : STYLE.headerRight,
    });
  });

  for (let row = first; row <= last; row++) {
    const hasQtyAndPrice = `OR(B${row}="",C${row}="")`;

    sheet.set({ ref: `A${row}`, style: STYLE.inputText });
    sheet.set({ ref: `B${row}`, style: STYLE.inputNumber });
    sheet.set({ ref: `C${row}`, style: STYLE.inputCurrency });

    if (isVat) {
      sheet.set({ ref: `D${row}`, number: 0.2, style: STYLE.inputPercent });
      sheet.set({
        ref: `E${row}`,
        formula: `IF(${hasQtyAndPrice},"",ROUND(B${row}*C${row}*D${row},2))`,
        cachedText: "",
        style: STYLE.formulaCurrency,
      });
      sheet.set({
        ref: `F${row}`,
        formula: `IF(${hasQtyAndPrice},"",ROUND(B${row}*C${row},2)+E${row})`,
        cachedText: "",
        style: STYLE.formulaCurrency,
      });
    } else {
      sheet.set({
        ref: `D${row}`,
        formula: `IF(${hasQtyAndPrice},"",ROUND(B${row}*C${row},2))`,
        cachedText: "",
        style: STYLE.formulaCurrency,
      });
    }
  }

  // totals
  const totalsRow = last + 2;
  let paymentRow: number;

  if (isVat) {
    sheet.set({
      ref: `E${totalsRow}`,
      text: "Net total",
      style: STYLE.totalLabelPlain,
    });
    sheet.set({
      ref: `F${totalsRow}`,
      formula: `SUM(F${first}:F${last})-SUM(E${first}:E${last})`,
      cachedNumber: 0,
      style: STYLE.formulaCurrency,
    });
    sheet.set({
      ref: `E${totalsRow + 1}`,
      text: "VAT total",
      style: STYLE.totalLabelPlain,
    });
    sheet.set({
      ref: `F${totalsRow + 1}`,
      formula: `SUM(E${first}:E${last})`,
      cachedNumber: 0,
      style: STYLE.formulaCurrency,
    });
    sheet.set({
      ref: `E${totalsRow + 2}`,
      text: `Total due (${variant.currencyCode})`,
      style: STYLE.totalLabel,
    });
    sheet.set({
      ref: `F${totalsRow + 2}`,
      formula: `F${totalsRow}+F${totalsRow + 1}`,
      cachedNumber: 0,
      style: STYLE.totalValue,
    });
    paymentRow = totalsRow + 4;
  } else {
    sheet.set({
      ref: `C${totalsRow}`,
      text: "Subtotal",
      style: STYLE.totalLabelPlain,
    });
    sheet.set({
      ref: `D${totalsRow}`,
      formula: `SUM(D${first}:D${last})`,
      cachedNumber: 0,
      style: STYLE.formulaCurrency,
    });
    sheet.set({
      ref: `C${totalsRow + 1}`,
      text: "Sales tax rate",
      style: STYLE.totalLabelPlain,
    });
    sheet.set({
      ref: `D${totalsRow + 1}`,
      number: 0,
      style: STYLE.inputPercentPrecise,
    });
    sheet.set({
      ref: `C${totalsRow + 2}`,
      text: "Sales tax",
      style: STYLE.totalLabelPlain,
    });
    sheet.set({
      ref: `D${totalsRow + 2}`,
      formula: `ROUND(D${totalsRow}*D${totalsRow + 1},2)`,
      cachedNumber: 0,
      style: STYLE.formulaCurrency,
    });
    sheet.set({
      ref: `C${totalsRow + 3}`,
      text: `Total due (${variant.currencyCode})`,
      style: STYLE.totalLabel,
    });
    sheet.set({
      ref: `D${totalsRow + 3}`,
      formula: `D${totalsRow}+D${totalsRow + 2}`,
      cachedNumber: 0,
      style: STYLE.totalValue,
    });
    paymentRow = totalsRow + 5;
  }

  // payment details and notes
  sheet.set({
    ref: `A${paymentRow}`,
    text: "Payment details",
    style: STYLE.section,
  });
  variant.payment.forEach((line, index) => {
    sheet.set({
      ref: `A${paymentRow + 1 + index}`,
      text: line,
      style: STYLE.inputText,
    });
  });
  const notesRow = paymentRow + 1 + variant.payment.length;
  sheet.set({
    ref: `A${notesRow}`,
    text: "[Notes, e.g. payment due within 30 days]",
    style: STYLE.inputText,
  });

  // credit, like the PDF's footer
  const creditRow = notesRow + 2;
  sheet.set({
    ref: `A${creditRow}`,
    text: OFFICE_INVOICE_TEMPLATE_CREDIT,
    style: STYLE.footer,
  });
  sheet.set({
    ref: `A${creditRow + 1}`,
    formula: `HYPERLINK("${OFFICE_INVOICE_TEMPLATE_SITE_URL}","${OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.xlsx}")`,
    cachedText: OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.xlsx,
    style: STYLE.footerLink,
  });

  const lastRow = creditRow + 1;
  const printArea = `'${INVOICE_XLSX_SHEET_NAME}'!$A$1:$${lastCol}$${lastRow}`;

  return {
    printArea,
    sharedStringsXml: sheet.sharedStringsXml(),
    worksheetXml: sheet.worksheetXml({
      columnWidths: columns.map(({ width }) => {
        return width;
      }),
      dimension: `A1:${lastCol}${lastRow}`,
      paperSize: variant.paper === "a4" ? PAPER_SIZE_A4 : PAPER_SIZE_LETTER,
    }),
  };
}

interface SetCellParams {
  ref: string;
  style: number;
  /** A shared string. */
  text?: string;
  number?: number;
  /** Without the leading `=`. */
  formula?: string;
  /**
   * What a formula shows before it is first computed: viewers that never calculate
   * (Quick Look, mail previews) show only this. For the blank template that's an empty
   * line and a zero total.
   */
  cachedText?: string;
  cachedNumber?: number;
}

interface WorksheetXmlParams {
  columnWidths: number[];
  dimension: string;
  paperSize: number;
}

/** A tiny in-memory worksheet: cells, row heights, merges and shared strings. */
function createSheet() {
  const cells = new Map<number, Map<number, string>>();
  const rowHeights = new Map<number, number>();
  const merges: string[] = [];
  const strings: string[] = [];

  function sharedStringIndex(text: string) {
    const existing = strings.indexOf(text);

    if (existing !== -1) {
      return existing;
    }

    strings.push(text);
    return strings.length - 1;
  }

  return {
    set({
      ref,
      style,
      text,
      number,
      formula,
      cachedText,
      cachedNumber,
    }: SetCellParams) {
      const { row, col } = parseRef(ref);
      let xml: string;

      if (formula !== undefined) {
        xml =
          cachedText === undefined
            ? `<c r="${ref}" s="${style}"><f>${escapeXml(formula)}</f><v>${cachedNumber ?? 0}</v></c>`
            : `<c r="${ref}" s="${style}" t="str"><f>${escapeXml(formula)}</f><v>${escapeXml(cachedText)}</v></c>`;
      } else if (text !== undefined) {
        xml = `<c r="${ref}" s="${style}" t="s"><v>${sharedStringIndex(text)}</v></c>`;
      } else if (number !== undefined) {
        xml = `<c r="${ref}" s="${style}"><v>${number}</v></c>`;
      } else {
        xml = `<c r="${ref}" s="${style}"/>`;
      }

      const rowCells = cells.get(row) ?? new Map<number, string>();
      rowCells.set(col, xml);
      cells.set(row, rowCells);
    },
    rowHeight({ row, height }: { row: number; height: number }) {
      rowHeights.set(row, height);
    },
    merge(range: string) {
      merges.push(range);
    },
    sharedStringsXml() {
      const items = strings
        .map((text) => {
          return `<si><t xml:space="preserve">${escapeXml(text)}</t></si>`;
        })
        .join("");

      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="${SPREADSHEET_NS}" count="${strings.length}" uniqueCount="${strings.length}">${items}</sst>`;
    },
    worksheetXml({ columnWidths, dimension, paperSize }: WorksheetXmlParams) {
      const cols = columnWidths
        .map((width, index) => {
          return `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;
        })
        .join("");

      const rowNumbers = [
        ...new Set([...cells.keys(), ...rowHeights.keys()]),
      ].toSorted((a, b) => {
        return a - b;
      });
      const rows = rowNumbers
        .map((row) => {
          const rowCells = cells.get(row) ?? new Map<number, string>();
          const cellsXml = [...rowCells.entries()]
            .toSorted(([a], [b]) => {
              return a - b;
            })
            .map(([, xml]) => {
              return xml;
            })
            .join("");
          const height = rowHeights.get(row);
          const heightAttrs =
            height === undefined ? "" : ` ht="${height}" customHeight="1"`;

          return `<row r="${row}"${heightAttrs}>${cellsXml}</row>`;
        })
        .join("");

      const mergeCells =
        merges.length === 0
          ? ""
          : `<mergeCells count="${merges.length}">${merges
              .map((range) => {
                return `<mergeCell ref="${range}"/>`;
              })
              .join("")}</mergeCells>`;

      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${SPREADSHEET_NS}" xmlns:r="${RELATIONSHIPS_NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="${dimension}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" tabSelected="1"><selection activeCell="A8" sqref="A8"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${cols}</cols><sheetData>${rows}</sheetData>${mergeCells}<printOptions horizontalCentered="1"/><pageMargins left="0.6" right="0.6" top="0.7" bottom="0.7" header="0.3" footer="0.3"/><pageSetup paperSize="${paperSize}" orientation="portrait" fitToWidth="1" fitToHeight="1"/></worksheet>`;
    },
  };
}

/** `"F12"` → row 12, column index 5. */
function parseRef(ref: string) {
  const match = /^([A-Z]+)(\d+)$/.exec(ref);

  if (!match?.[1] || !match[2]) {
    throw new Error(`Invalid cell reference: ${ref}`);
  }

  const col = match[1].split("").reduce((total, letter) => {
    return total * 26 + (letter.codePointAt(0) ?? 0) - 64;
  }, 0);

  return { row: Number(match[2]), col: col - 1 };
}

/** Column index 0 → `"A"`. The sheet never goes past Z. */
function columnLetter(index: number) {
  return String.fromCodePoint(65 + index);
}

interface WorkbookXmlParams {
  printArea: string;
}

function workbookXml({ printArea }: WorkbookXmlParams) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${SPREADSHEET_NS}" xmlns:r="${RELATIONSHIPS_NS}"><bookViews><workbookView/></bookViews><sheets><sheet name="${INVOICE_XLSX_SHEET_NAME}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">${escapeXml(printArea)}</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
}

interface StylesXmlParams {
  currencySymbol: string;
  dateFormat: string;
}

function stylesXml({ currencySymbol, dateFormat }: StylesXmlParams) {
  const currencyFormat = escapeXml(`"${currencySymbol}"#,##0.00`);

  // the order of `cellXfs` below is the `STYLE` map's
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${SPREADSHEET_NS}"><numFmts count="2"><numFmt numFmtId="${NUM_FMT.currency}" formatCode="${currencyFormat}"/><numFmt numFmtId="${NUM_FMT.date}" formatCode="${dateFormat}"/></numFmts><fonts count="6"><font><sz val="11"/><color rgb="FF171717"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF171717"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="22"/><color rgb="FF171717"/><name val="Arial"/><family val="2"/></font><font><sz val="11"/><color rgb="FF525252"/><name val="Arial"/><family val="2"/></font><font><sz val="9"/><color rgb="FF737373"/><name val="Arial"/><family val="2"/></font><font><u/><sz val="9"/><color rgb="FF1D4ED8"/><name val="Arial"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFEF9C3"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="4"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="medium"><color rgb="FF171717"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF171717"/></top><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFE5E5E5"/></left><right style="thin"><color rgb="FFE5E5E5"/></right><top style="thin"><color rgb="FFE5E5E5"/></top><bottom style="thin"><color rgb="FFE5E5E5"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="19">${[
    // default
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`,
    // title
    `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>`,
    // label
    `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right"/></xf>`,
    // inputText
    `<xf numFmtId="0" fontId="0" fillId="2" borderId="3" xfId="0" applyFill="1" applyBorder="1"/>`,
    // inputDate
    `<xf numFmtId="${NUM_FMT.date}" fontId="0" fillId="2" borderId="3" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>`,
    // section
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>`,
    // headerLeft
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>`,
    // headerRight
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>`,
    // inputNumber
    `<xf numFmtId="0" fontId="0" fillId="2" borderId="3" xfId="0" applyFill="1" applyBorder="1"/>`,
    // inputCurrency
    `<xf numFmtId="${NUM_FMT.currency}" fontId="0" fillId="2" borderId="3" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"/>`,
    // inputPercent
    `<xf numFmtId="9" fontId="0" fillId="2" borderId="3" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"/>`,
    // formulaCurrency
    `<xf numFmtId="${NUM_FMT.currency}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`,
    // totalLabel
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>`,
    // totalValue
    `<xf numFmtId="${NUM_FMT.currency}" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>`,
    // footer
    `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>`,
    // footerLink
    `<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1"/>`,
    // totalLabelPlain
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right"/></xf>`,
    // formulaDate
    `<xf numFmtId="${NUM_FMT.date}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right"/></xf>`,
    // inputPercentPrecise: built-in 0.00%, for sales tax rates like 8.875%
    `<xf numFmtId="10" fontId="0" fillId="2" borderId="3" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"/>`,
  ].join(
    "",
  )}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}

/** Indexes into `cellXfs` in `styles.xml`. */
const STYLE = {
  title: 1,
  label: 2,
  inputText: 3,
  inputDate: 4,
  section: 5,
  headerLeft: 6,
  headerRight: 7,
  inputNumber: 8,
  inputCurrency: 9,
  inputPercent: 10,
  formulaCurrency: 11,
  totalLabel: 12,
  totalValue: 13,
  footer: 14,
  footerLink: 15,
  totalLabelPlain: 16,
  formulaDate: 17,
  inputPercentPrecise: 18,
} as const;

const NUM_FMT = { currency: 164, date: 165 } as const;

/** `pageSetup`'s paper sizes. */
const PAPER_SIZE_LETTER = 1;
const PAPER_SIZE_A4 = 9;

const SPREADSHEET_NS =
  "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELATIONSHIPS_NS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;

const WORKBOOK_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`;

const APP_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>EasyInvoicePDF</Application></Properties>`;
