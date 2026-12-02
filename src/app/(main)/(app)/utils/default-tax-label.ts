import type { SupportedLanguages } from "@/app/schema";

import { INVOICE_PDF_TRANSLATIONS } from "../pdf-i18n-translations/pdf-translations";

/**
 * The tax's name in an invoice language ("VAT", "MwSt.", "TVA", "IVA", ...): what the tax
 * label is set to when the language changes, and what its reset puts back.
 */
export function getDefaultTaxLabel(language: SupportedLanguages) {
  return INVOICE_PDF_TRANSLATIONS[language].invoiceItemsTable.vat;
}
