import type { InvoiceData } from "@/app/schema";

import { SOFT_HYPHEN } from "../components/invoice-templates/common/hyphenate-cell-word";
import { INVOICE_PDF_TRANSLATIONS } from "../pdf-i18n-translations/pdf-translations";

/**
 * The label the PDF prints for the amount to pay ("To pay" in the default template,
 * "Amount Due" in the Stripe one) or the payment due date ("Payment date", "Date due"):
 * the user's typed label, or the template's own in the PDF language, so an untouched
 * invoice stays translated.
 */
export function getPaymentLabel({ invoiceData, label }: GetPaymentLabelArgs) {
  const typedLabel = invoiceData[PAYMENT_LABEL_FIELDS[label]]?.trim() ?? "";

  if (typedLabel) {
    return typedLabel;
  }

  const t = INVOICE_PDF_TRANSLATIONS[invoiceData.language];
  const isStripe = invoiceData.template === "stripe";

  switch (label) {
    case "amountDue": {
      return isStripe ? t.stripe.amountDue : t.paymentTotals.toPay;
    }
    case "dueDate": {
      return isStripe ? t.stripe.dateDue : t.paymentInfo.paymentDate;
    }
  }
}

/** The label an empty field prints, for the form's placeholder and help line. */
export function getDefaultPaymentLabel({
  invoiceData,
  label,
}: GetDefaultPaymentLabelArgs) {
  const defaultLabel = getPaymentLabel({
    invoiceData: { ...invoiceData, amountDueLabel: "", dueDateLabel: "" },
    label,
  });

  // the catalog's break marks only matter in the PDF
  return defaultLabel.split(SOFT_HYPHEN).join("").replace(/\s+/g, " ").trim();
}

/** The invoice field that holds each payment label's typed text. */
export const PAYMENT_LABEL_FIELDS = {
  amountDue: "amountDueLabel",
  dueDate: "dueDateLabel",
} as const satisfies Record<string, keyof InvoiceData>;

/** A payment label the user can rename. */
export type PaymentLabel = keyof typeof PAYMENT_LABEL_FIELDS;

interface GetPaymentLabelArgs {
  /** The invoice's language, template and typed labels. */
  invoiceData: Pick<
    InvoiceData,
    "language" | "template" | "amountDueLabel" | "dueDateLabel"
  >;
  /** Which label to resolve. */
  label: PaymentLabel;
}

interface GetDefaultPaymentLabelArgs {
  /** The invoice's language and template; any typed label is ignored. */
  invoiceData: Pick<InvoiceData, "language" | "template">;
  /** Which label's default to describe. */
  label: PaymentLabel;
}
