/**
 * Writes the downloadable Word and Excel invoice templates to `public/`, from the
 * builders in `src/lib/office-invoice-templates/`. Run with
 * `pnpm generate:office-templates` after changing them, and commit the files: the
 * unit test fails while a committed file differs from what the builders produce.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { buildInvoiceDocx } from "../src/lib/office-invoice-templates/build-invoice-docx";
import { buildInvoiceXlsx } from "../src/lib/office-invoice-templates/build-invoice-xlsx";
import {
  OFFICE_INVOICE_TEMPLATE_HREFS,
  type OfficeInvoiceTemplateVariantId,
} from "../src/lib/office-invoice-templates/office-invoice-template-variants";

const PUBLIC_DIR = path.join(import.meta.dirname, "..", "public");

const BUILDERS = {
  xlsx: buildInvoiceXlsx,
  docx: buildInvoiceDocx,
} as const;

for (const format of ["xlsx", "docx"] as const) {
  for (const variantId of Object.keys(
    OFFICE_INVOICE_TEMPLATE_HREFS[format],
  ) as OfficeInvoiceTemplateVariantId[]) {
    const href = OFFICE_INVOICE_TEMPLATE_HREFS[format][variantId];
    const filePath = path.join(PUBLIC_DIR, href);
    const bytes = await BUILDERS[format](variantId);

    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, bytes);
    console.info(`wrote ${path.relative(process.cwd(), filePath)}`);
  }
}
