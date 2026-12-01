import { sampleInvoicePdfResponse } from "../sample-invoice-pdf-response";

/** Rendered once at build time and served as a static file. */
export const dynamic = "force-static";

/** The filled-in sample invoice on A4 paper, linked from `/invoice-template-pdf`. */
export function GET() {
  return sampleInvoicePdfResponse({
    pageSize: "A4",
    fileName: "sample-invoice-a4.pdf",
  });
}
