import { renderInvoicePdfBuffer } from "@/app/api/generate-invoice/render-pdf-on-server";

import { SAMPLE_INVOICE_PDF_DATA } from "./sample-invoice-pdf-data";

interface SampleInvoicePdfResponseParams {
  /** Paper size to render. */
  pageSize: "A4" | "LETTER";
  /** The name a browser saves the file under; matches the URL's last segment. */
  fileName: string;
}

/**
 * The sample invoice PDF as an HTTP response: `SAMPLE_INVOICE_PDF_DATA` rendered with the
 * app's own default template, so it is exactly what a downloaded invoice looks like,
 * footer credit included.
 *
 * `inline` so a click opens it in the browser's PDF viewer; the links on the landing
 * page carry a `download` attribute to save it instead.
 */
export async function sampleInvoicePdfResponse({
  pageSize,
  fileName,
}: SampleInvoicePdfResponseParams) {
  const pdf = await renderInvoicePdfBuffer({
    invoiceData: SAMPLE_INVOICE_PDF_DATA,
    pageSize,
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
    },
  });
}
