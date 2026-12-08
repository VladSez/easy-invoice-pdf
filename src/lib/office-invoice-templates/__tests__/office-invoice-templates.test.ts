import { readFile } from "node:fs/promises";
import path from "node:path";

import JSZip from "jszip";
import { describe, expect, it } from "vitest";

import { buildInvoiceDocx } from "../build-invoice-docx";
import {
  buildInvoiceXlsx,
  INVOICE_XLSX_ITEM_ROWS,
  INVOICE_XLSX_SHEET_NAME,
} from "../build-invoice-xlsx";
import {
  OFFICE_INVOICE_TEMPLATE_CREDIT,
  OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE,
  OFFICE_INVOICE_TEMPLATE_HREFS,
  OFFICE_INVOICE_TEMPLATE_SITE_URL,
  type OfficeInvoiceTemplateVariantId,
} from "../office-invoice-template-variants";

const PUBLIC_DIR = path.join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "..",
  "public",
);

const VARIANTS = [
  "uk",
  "us",
] as const satisfies OfficeInvoiceTemplateVariantId[];

describe("Excel invoice templates", () => {
  it.each(VARIANTS)(
    "the committed %s file matches the builder (else run `pnpm generate:office-templates`)",
    async (variantId) => {
      const committed = await readCommitted(
        OFFICE_INVOICE_TEMPLATE_HREFS.xlsx[variantId],
      );

      expect(Buffer.from(await buildInvoiceXlsx(variantId))).toEqual(committed);
    },
  );

  it("UK: VAT per line, VAT total and gross total add up", async () => {
    const sheet = await openSheet("uk");
    const { first, last } = INVOICE_XLSX_ITEM_ROWS;

    expect(sheet.text("A1")).toBe("INVOICE");
    expect(headerRow(sheet, ["A", "B", "C", "D", "E", "F"])).toEqual([
      "Description",
      "Qty",
      "Net price",
      "VAT %",
      "VAT",
      "Gross",
    ]);
    expect(sheet.formula(`E${first}`)).toBe(
      `IF(OR(B${first}="",C${first}=""),"",ROUND(B${first}*C${first}*D${first},2))`,
    );
    expect(sheet.formula(`F${last}`)).toBe(
      `IF(OR(B${last}="",C${last}=""),"",ROUND(B${last}*C${last},2)+E${last})`,
    );
    expect(sheet.text("E28")).toBe("Net total");
    expect(sheet.text("E29")).toBe("VAT total");
    expect(sheet.text("E30")).toBe("Total due (GBP)");

    // 4 days × £450 at 20% and 1 × £120 at 5%; the other ten rows stay empty
    const values = evaluate(sheet, {
      B15: 4,
      C15: 450,
      B16: 1,
      C16: 120,
      D16: 0.05,
    });

    expect(values("E15")).toBe(360);
    expect(values("F15")).toBe(2160);
    expect(values("E17")).toBe("");
    expect(values("F28")).toBe(1920);
    expect(values("F29")).toBe(366);
    expect(values("F30")).toBe(2286);
    expect(sheet.styles).toContain('formatCode="&quot;£&quot;#,##0.00"');
    expect(sheet.styles).toContain('formatCode="dd/mm/yyyy"');
    expect(sheet.worksheet).toContain('<pageSetup paperSize="9"');
  });

  it("US: amount per line, then one sales tax rate on the subtotal", async () => {
    const sheet = await openSheet("us");

    expect(headerRow(sheet, ["A", "B", "C", "D"])).toEqual([
      "Description",
      "Qty",
      "Unit price",
      "Amount",
    ]);
    expect(sheet.text("C28")).toBe("Subtotal");
    expect(sheet.text("C29")).toBe("Sales tax rate");
    expect(sheet.text("C31")).toBe("Total due (USD)");

    const values = evaluate(sheet, {
      B15: 10,
      C15: 85.5,
      B16: 2,
      C16: 300,
      D29: 0.08,
    });

    expect(values("D15")).toBe(855);
    expect(values("D28")).toBe(1455);
    expect(values("D30")).toBe(116.4);
    expect(values("D31")).toBe(1571.4);
    expect(sheet.styles).toContain('formatCode="&quot;$&quot;#,##0.00"');
    expect(sheet.styles).toContain('formatCode="mm/dd/yyyy"');
    expect(sheet.worksheet).toContain('<pageSetup paperSize="1"');
  });

  it.each([
    { variantId: "uk", total: "F30" },
    { variantId: "us", total: "D31" },
  ] as const)(
    "the $variantId file is blank, prints on one page and carries the credit",
    async ({ variantId, total }) => {
      const sheet = await openSheet(variantId);

      // a viewer that never calculates (Quick Look, mail previews) shows the cached 0
      expect(evaluate(sheet, {})(total)).toBe(0);
      expect(sheet.worksheet).toContain(`<c r="${total}" s="13"><f>`);
      expect(sheet.worksheet).toContain('fitToWidth="1" fitToHeight="1"');
      expect(sheet.workbook).toContain(`name="${INVOICE_XLSX_SHEET_NAME}"`);
      expect(sheet.workbook).toContain("_xlnm.Print_Area");
      expect(sheet.workbook).toContain('fullCalcOnLoad="1"');
      expect(sheet.strings).toContain(OFFICE_INVOICE_TEMPLATE_CREDIT);
      expect(sheet.worksheet).toContain(
        `HYPERLINK(&quot;${OFFICE_INVOICE_TEMPLATE_SITE_URL}&quot;,&quot;${OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.xlsx}&quot;)`,
      );
    },
  );
});

describe("Word invoice templates", () => {
  it.each(VARIANTS)(
    "the committed %s file matches the builder (else run `pnpm generate:office-templates`)",
    async (variantId) => {
      const committed = await readCommitted(
        OFFICE_INVOICE_TEMPLATE_HREFS.docx[variantId],
      );

      expect(Buffer.from(await buildInvoiceDocx(variantId))).toEqual(committed);
    },
  );

  it.each([
    {
      variantId: "uk",
      pageSize: '<w:pgSz w:w="11906" w:h="16838"/>',
      labels: [
        "Net price",
        "VAT %",
        "Net total",
        "VAT total",
        "Total due (GBP)",
        "Date of issue [DD/MM/YYYY]",
      ],
    },
    {
      variantId: "us",
      pageSize: '<w:pgSz w:w="12240" w:h="15840"/>',
      labels: [
        "Unit price",
        "Subtotal",
        "Sales tax [0%]",
        "Total due (USD)",
        "Date of issue [MM/DD/YYYY]",
      ],
    },
  ] as const)(
    "the $variantId file has its labels, paper size and credit",
    async ({ variantId, pageSize, labels }) => {
      const committed = await readCommitted(
        OFFICE_INVOICE_TEMPLATE_HREFS.docx[variantId],
      );
      const zip = await JSZip.loadAsync(committed);
      const document = await readPart(zip, "word/document.xml");
      const text = [...document.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
        .map(([, run]) => {
          return run;
        })
        .join("\n");

      expect(document).toContain(pageSize);
      for (const label of [
        "INVOICE",
        "From",
        "Bill to",
        "Description",
        ...labels,
      ]) {
        expect(text.split("\n")).toContain(label);
      }
      expect(text).toContain(OFFICE_INVOICE_TEMPLATE_CREDIT);
      expect(text).toContain(OFFICE_INVOICE_TEMPLATE_GENERATOR_LINE.docx);
      expect(await readPart(zip, "word/_rels/document.xml.rels")).toContain(
        `Target="${OFFICE_INVOICE_TEMPLATE_SITE_URL}" TargetMode="External"`,
      );
    },
  );
});

async function readCommitted(href: string) {
  return await readFile(path.join(PUBLIC_DIR, href));
}

async function readPart(zip: JSZip, partPath: string) {
  const part = zip.file(partPath);

  if (!part) {
    throw new Error(`Missing part: ${partPath}`);
  }

  return await part.async("string");
}

/** The committed `.xlsx`, unzipped, with lookups by cell reference. */
async function openSheet(variantId: OfficeInvoiceTemplateVariantId) {
  const zip = await JSZip.loadAsync(
    await readCommitted(OFFICE_INVOICE_TEMPLATE_HREFS.xlsx[variantId]),
  );
  const worksheet = await readPart(zip, "xl/worksheets/sheet1.xml");
  const strings = [
    ...(await readPart(zip, "xl/sharedStrings.xml")).matchAll(
      /<t[^>]*>([^<]*)<\/t>/g,
    ),
  ].map(([, text]) => {
    return unescapeXml(text ?? "");
  });
  const cells = new Map(
    [
      ...worksheet.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>(.*?)<\/c>)/g),
    ].map(([, ref, attrs, inner]) => {
      return [ref ?? "", { attrs: attrs ?? "", inner: inner ?? "" }];
    }),
  );

  return {
    worksheet,
    strings,
    workbook: await readPart(zip, "xl/workbook.xml"),
    styles: await readPart(zip, "xl/styles.xml"),
    cells,
    text(ref: string) {
      const cell = cells.get(ref);
      const index = /<v>(\d+)<\/v>/.exec(cell?.inner ?? "")?.[1];

      return cell?.attrs.includes('t="s"') && index !== undefined
        ? strings[Number(index)]
        : undefined;
    },
    formula(ref: string) {
      const formula = /<f>(.*?)<\/f>/.exec(cells.get(ref)?.inner ?? "")?.[1];

      return formula === undefined ? undefined : unescapeXml(formula);
    },
  };
}

function headerRow(
  sheet: Awaited<ReturnType<typeof openSheet>>,
  columns: string[],
) {
  return columns.map((col) => {
    return sheet.text(`${col}14`);
  });
}

type CellValue = number | string;

/**
 * Compute the sheet as a spreadsheet app would, with `inputs` typed into it. Covers the
 * formula subset the template uses: IF, OR, ROUND, SUM over a column range, + - *, and
 * `=""`. Formulas outside that subset fail the test rather than pass silently.
 */
function evaluate(
  sheet: Awaited<ReturnType<typeof openSheet>>,
  inputs: Record<string, number>,
) {
  const cache = new Map<string, CellValue>();

  function value(ref: string): CellValue {
    if (ref in inputs) {
      return inputs[ref] ?? "";
    }

    const cached = cache.get(ref);

    if (cached !== undefined) {
      return cached;
    }

    const formula = sheet.formula(ref);
    let result: CellValue;

    if (formula === undefined) {
      const number = /<v>([\d.]+)<\/v>/.exec(
        sheet.cells.get(ref)?.inner ?? "",
      )?.[1];
      result =
        sheet.cells.get(ref)?.attrs.includes('t="s"') || number === undefined
          ? ""
          : Number(number);
    } else {
      result = run(formula);
    }

    cache.set(ref, result);
    return result;
  }

  function run(formula: string): CellValue {
    if (!/^[A-Z0-9(),.:+*\-="]*$/.test(formula)) {
      throw new Error(`Formula outside the evaluator's subset: ${formula}`);
    }

    const js = formula
      .replaceAll(/SUM\(([A-Z]+\d+):([A-Z]+\d+)\)/g, 'SUM("$1","$2")')
      .replaceAll(/\b([A-Z]+\d+)\b(?!")/g, 'v("$1")')
      .replaceAll('=""', '===""');
    // the formulas are the template's own, read from the committed file
    // oxlint-disable-next-line typescript/no-implied-eval
    const fn = new Function("v", "IF", "OR", "ROUND", "SUM", `return ${js};`);

    return fn(
      value,
      (condition: boolean, whenTrue: CellValue, whenFalse: CellValue) => {
        return condition ? whenTrue : whenFalse;
      },
      (...conditions: boolean[]) => {
        return conditions.some(Boolean);
      },
      (number: number, digits: number) => {
        return Math.round(number * 10 ** digits) / 10 ** digits;
      },
      (from: string, to: string) => {
        const col = from.replace(/\d+/, "");
        const start = Number(from.replace(/[A-Z]+/, ""));
        const end = Number(to.replace(/[A-Z]+/, ""));
        let sum = 0;

        for (let row = start; row <= end; row++) {
          const cell = value(`${col}${row}`);
          sum += typeof cell === "number" ? cell : 0;
        }

        return Math.round(sum * 100) / 100;
      },
    ) as CellValue;
  }

  return value;
}

function unescapeXml(text: string) {
  return text
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}
