import type { OfficeInvoiceTemplateVariantId } from "./office-invoice-template-variants";

/**
 * Marks a Google file that has not been created yet. A unit test fails in CI while any id
 * below still starts with it, so the page can't be merged with dead buttons.
 */
export const MISSING_GOOGLE_FILE_ID_PREFIX = "MISSING";

/**
 * The Google Docs and Sheets copies of the Word and Excel templates, by file id.
 *
 * To fill one in: upload the matching file from `public/invoice-templates/` to Google
 * Drive, open it with Google Docs or Sheets, use File > Save as Google Docs (or Sheets),
 * and share the result as "Anyone with the link" / "Viewer". The id is the part of its
 * address between `/d/` and `/edit`.
 */
export const GOOGLE_INVOICE_TEMPLATE_FILE_IDS = {
  document: {
    us: "MISSING_GOOGLE_DOC_US",
    uk: "MISSING_GOOGLE_DOC_UK",
  },
  spreadsheets: {
    us: "MISSING_GOOGLE_SHEET_US",
    uk: "MISSING_GOOGLE_SHEET_UK",
  },
} as const satisfies Record<
  GoogleEditor,
  Record<OfficeInvoiceTemplateVariantId, string>
>;

/**
 * Links that open Google's "Make a copy" page for each file, which saves the copy to the
 * visitor's own Drive.
 */
export const GOOGLE_INVOICE_TEMPLATE_COPY_HREFS = {
  document: {
    us: googleCopyHref({ editor: "document", variantId: "us" }),
    uk: googleCopyHref({ editor: "document", variantId: "uk" }),
  },
  spreadsheets: {
    us: googleCopyHref({ editor: "spreadsheets", variantId: "us" }),
    uk: googleCopyHref({ editor: "spreadsheets", variantId: "uk" }),
  },
} as const;

/** The path segment Google gives each editor. */
type GoogleEditor = "document" | "spreadsheets";

interface GoogleCopyHrefParams {
  editor: GoogleEditor;
  variantId: OfficeInvoiceTemplateVariantId;
}

function googleCopyHref({ editor, variantId }: GoogleCopyHrefParams) {
  const id = GOOGLE_INVOICE_TEMPLATE_FILE_IDS[editor][variantId];

  return `https://docs.google.com/${editor}/d/${id}/copy` as const;
}
