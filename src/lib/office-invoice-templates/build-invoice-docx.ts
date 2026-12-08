import {
  OFFICE_INVOICE_TEMPLATE_CREDIT,
  OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE,
  OFFICE_INVOICE_TEMPLATE_SITE_URL,
  OFFICE_INVOICE_TEMPLATE_VARIANTS,
  type OfficeInvoiceTemplateVariantId,
} from "./office-invoice-template-variants";
import { corePropertiesXml, escapeXml, zipOfficePackage } from "./office-zip";

/** Empty rows in the line-item table. */
const INVOICE_DOCX_ITEM_ROWS = 6;

/**
 * Build the Word invoice template for one variant as `.docx` bytes.
 *
 * Hand-written WordprocessingML, like the Excel file. Placeholders sit in [square
 * brackets] for the reader to type over. Word tables don't add themselves up, so the
 * amounts and totals are left blank; the landing says so and points to the Excel file
 * and the online generator for that.
 */
export async function buildInvoiceDocx(
  variantId: OfficeInvoiceTemplateVariantId,
): Promise<Uint8Array> {
  const variant = OFFICE_INVOICE_TEMPLATE_VARIANTS[variantId];

  return await zipOfficePackage({
    "[Content_Types].xml": CONTENT_TYPES_XML,
    "_rels/.rels": ROOT_RELS_XML,
    "docProps/core.xml": corePropertiesXml({
      title: `Invoice template (${variant.id.toUpperCase()})`,
      description: `${OFFICE_INVOICE_TEMPLATE_CREDIT}. ${OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.docx}.`,
    }),
    "docProps/app.xml": APP_XML,
    "word/document.xml": documentXml(variantId),
    "word/styles.xml": stylesXml(variant.id === "uk" ? "en-GB" : "en-US"),
    "word/_rels/document.xml.rels": DOCUMENT_RELS_XML,
  });
}

function documentXml(variantId: OfficeInvoiceTemplateVariantId) {
  const variant = OFFICE_INVOICE_TEMPLATE_VARIANTS[variantId];
  const isVat = variant.tax === "vat";
  const page = PAGE[variant.paper];
  const contentWidth = page.width - page.margin * 2;
  const datePlaceholder = `[${variant.dateFormat.toUpperCase()}]`;
  const half = contentWidth / 2;
  const symbol = variant.currencySymbol;

  const header = table({
    widths: [half, half],
    rows: [
      [
        cell({
          width: half,
          content: paragraph({ text: "INVOICE", style: "Title" }),
        }),
        cell({
          width: half,
          content: [
            `Invoice no. [001]`,
            `Date of issue ${datePlaceholder}`,
            `Due date ${datePlaceholder}`,
          ]
            .map((text) => {
              return paragraph({ text, align: "right" });
            })
            .join(""),
        }),
      ],
    ],
  });

  const parties = table({
    widths: [half, half],
    rows: [
      [
        cell({
          width: half,
          content:
            paragraph({ text: "From", bold: true }) +
            variant.seller
              .map((text) => {
                return paragraph({ text });
              })
              .join(""),
        }),
        cell({
          width: half,
          content:
            paragraph({ text: "Bill to", bold: true }) +
            variant.buyer
              .map((text) => {
                return paragraph({ text });
              })
              .join(""),
        }),
      ],
    ],
  });

  // UK: Description · Qty · Net price · VAT % · Amount (net)
  // US: Description · Qty · Unit price · Amount
  const itemHeaders = isVat
    ? ["Description", "Qty", "Net price", "VAT %", "Amount"]
    : ["Description", "Qty", "Unit price", "Amount"];
  const numberColumnWidth = isVat ? 1300 : 1500;
  const itemWidths = [
    contentWidth - numberColumnWidth * (itemHeaders.length - 1),
    ...itemHeaders.slice(1).map(() => {
      return numberColumnWidth;
    }),
  ];
  const itemRows = [
    itemHeaders.map((text, index) => {
      return cell({
        width: itemWidths[index] ?? numberColumnWidth,
        bottomBorder: "heavy",
        content: paragraph({
          text,
          bold: true,
          align: index === 0 ? "left" : "right",
        }),
      });
    }),
    ...Array.from({ length: INVOICE_DOCX_ITEM_ROWS }, (_, rowIndex) => {
      return itemHeaders.map((_header, index) => {
        return cell({
          width: itemWidths[index] ?? numberColumnWidth,
          bottomBorder: "light",
          content: paragraph({
            text: rowIndex === 0 && index === 0 ? "[What you did]" : "",
            align: index === 0 ? "left" : "right",
          }),
        });
      });
    }),
  ];
  const items = table({ widths: itemWidths, rows: itemRows });

  const totalLines = isVat
    ? [
        { label: "Net total", value: symbol },
        { label: "VAT total", value: symbol },
      ]
    : [
        { label: "Subtotal", value: symbol },
        { label: "Sales tax [0%]", value: symbol },
      ];
  const totalsLabelWidth = 2600;
  const totalsValueWidth = 1800;
  const totalsIndent = contentWidth - totalsLabelWidth - totalsValueWidth;
  const totals = table({
    widths: [totalsLabelWidth, totalsValueWidth],
    indent: totalsIndent,
    rows: [
      ...totalLines.map(({ label, value }) => {
        return [
          cell({
            width: totalsLabelWidth,
            content: paragraph({ text: label }),
          }),
          cell({
            width: totalsValueWidth,
            content: paragraph({ text: value, align: "right" }),
          }),
        ];
      }),
      [
        cell({
          width: totalsLabelWidth,
          topBorder: true,
          content: paragraph({
            text: `Total due (${variant.currencyCode})`,
            bold: true,
          }),
        }),
        cell({
          width: totalsValueWidth,
          topBorder: true,
          content: paragraph({ text: symbol, bold: true, align: "right" }),
        }),
      ],
    ],
  });

  const payment =
    paragraph({ text: "Payment details", bold: true }) +
    variant.payment
      .map((text) => {
        return paragraph({ text });
      })
      .join("") +
    paragraph({ text: "" }) +
    paragraph({ text: "[Notes, e.g. payment due within 30 days]" });

  const credit =
    paragraph({
      text: OFFICE_INVOICE_TEMPLATE_CREDIT,
      size: 16,
      color: "737373",
      spaceBefore: 480,
    }) + hyperlinkParagraph(OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.docx);

  const spacer = paragraph({ text: "" });

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${WORD_NS}" xmlns:r="${RELATIONSHIPS_NS}"><w:body>${header}${spacer}${parties}${spacer}${items}${spacer}${totals}${spacer}${payment}${credit}<w:sectPr><w:pgSz w:w="${page.width}" w:h="${page.height}"/><w:pgMar w:top="${page.margin}" w:right="${page.margin}" w:bottom="${page.margin}" w:left="${page.margin}" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}

interface ParagraphParams {
  text: string;
  bold?: boolean;
  align?: "left" | "right";
  /** A paragraph style id from `styles.xml`. */
  style?: "Title";
  /** Half-points. */
  size?: number;
  /** Hex, no `#`. */
  color?: string;
  /** Twips above the paragraph. */
  spaceBefore?: number;
}

function paragraph({
  text,
  bold = false,
  align = "left",
  style,
  size,
  color,
  spaceBefore,
}: ParagraphParams) {
  const paragraphProps = [
    style ? `<w:pStyle w:val="${style}"/>` : "",
    spaceBefore === undefined ? "" : `<w:spacing w:before="${spaceBefore}"/>`,
    align === "right" ? `<w:jc w:val="right"/>` : "",
  ].join("");
  const runProps = [
    RUN_FONT,
    bold ? "<w:b/>" : "",
    color ? `<w:color w:val="${color}"/>` : "",
    size === undefined
      ? ""
      : `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`,
  ].join("");
  const run =
    text === ""
      ? ""
      : `<w:r><w:rPr>${runProps}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;

  return `<w:p>${paragraphProps ? `<w:pPr>${paragraphProps}</w:pPr>` : ""}${run}</w:p>`;
}

/** The line pointing to the online generator, linked to the site. */
function hyperlinkParagraph(text: string) {
  return `<w:p><w:hyperlink r:id="${HYPERLINK_REL_ID}" w:history="1"><w:r><w:rPr>${RUN_FONT}<w:color w:val="1D4ED8"/><w:u w:val="single"/><w:sz w:val="16"/><w:szCs w:val="16"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:hyperlink></w:p>`;
}

interface CellParams {
  width: number;
  content: string;
  bottomBorder?: "heavy" | "light";
  topBorder?: boolean;
}

function cell({ width, content, bottomBorder, topBorder = false }: CellParams) {
  const borders = [
    topBorder
      ? `<w:top w:val="single" w:sz="8" w:space="0" w:color="171717"/>`
      : "",
    bottomBorder === "heavy"
      ? `<w:bottom w:val="single" w:sz="12" w:space="0" w:color="171717"/>`
      : bottomBorder === "light"
        ? `<w:bottom w:val="single" w:sz="4" w:space="0" w:color="D4D4D4"/>`
        : "",
  ].join("");

  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${borders ? `<w:tcBorders>${borders}</w:tcBorders>` : ""}</w:tcPr>${content}</w:tc>`;
}

interface TableParams {
  widths: number[];
  rows: string[][];
  /** Twips from the left margin, to push a narrow table to the right. */
  indent?: number;
}

/** A borderless table: the cells draw their own rules. */
function table({ widths, rows, indent }: TableParams) {
  const total = widths.reduce((sum, width) => {
    return sum + width;
  }, 0);
  const grid = widths
    .map((width) => {
      return `<w:gridCol w:w="${width}"/>`;
    })
    .join("");
  const indentXml =
    indent === undefined ? "" : `<w:tblInd w:w="${indent}" w:type="dxa"/>`;
  const rowsXml = rows
    .map((cells) => {
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join("")}</w:tr>`;
    })
    .join("");

  return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/>${indentXml}<w:tblBorders><w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rowsXml}</w:tbl>`;
}

/** Page sizes and margins in twips: A4 with 2 cm margins, Letter with 1 inch. */
const PAGE = {
  a4: { width: 11_906, height: 16_838, margin: 1134 },
  letter: { width: 12_240, height: 15_840, margin: 1440 },
} as const;

const HYPERLINK_REL_ID = "rId2";

/**
 * Set on every run as well as in the document defaults, which simpler readers (macOS
 * Quick Look, TextEdit) ignore.
 */
const RUN_FONT = `<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>`;

const WORD_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const RELATIONSHIPS_NS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

/** `language` is what Word spell-checks the placeholders against. */
function stylesXml(language: "en-GB" | "en-US") {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="${WORD_NS}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:color w:val="171717"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="${language}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
}

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;

const DOCUMENT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="${HYPERLINK_REL_ID}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${OFFICE_INVOICE_TEMPLATE_SITE_URL}" TargetMode="External"/></Relationships>`;

const APP_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>EasyInvoicePDF</Application></Properties>`;
