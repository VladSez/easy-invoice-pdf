import { PROD_WEBSITE_URL } from "@/config";

import { buildOpenSourceInvoicingMarkdown } from "../open-source-invoicing-software/build-open-source-invoicing-markdown";
import { OPEN_SOURCE_INVOICING_SLUG } from "../open-source-invoicing-software/compared-tools";

/**
 * `/open-source-invoicing-software.md`: the article as Markdown, linked from the byline
 * ("Copy as Markdown", ".md") and from the line under the author card. Built at build time
 * from the same data as the page. Its canonical is the HTML page, so search engines index
 * that one rather than this copy.
 */
export const dynamic = "force-static";

export function GET() {
  return new Response(buildOpenSourceInvoicingMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${PROD_WEBSITE_URL}/${OPEN_SOURCE_INVOICING_SLUG}>; rel="canonical"`,
    },
  });
}
