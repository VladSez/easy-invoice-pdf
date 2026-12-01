import { sampleInvoicePdfResponse } from "../sample-invoice-pdf-response";

/** Rendered once at build time and served as a static file. */
export const dynamic = "force-static";

/** The filled-in sample invoice on US Letter paper, linked from `/invoice-template-pdf`. */
export function GET() {
  return sampleInvoicePdfResponse({
    pageSize: "LETTER",
    fileName: "sample-invoice-letter.pdf",
  });
}
