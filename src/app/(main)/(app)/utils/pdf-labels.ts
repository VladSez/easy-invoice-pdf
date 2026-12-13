import type { BuyerData, InvoiceData, SellerData } from "@/app/schema";

import { SOFT_HYPHEN } from "../components/invoice-templates/common/hyphenate-cell-word";
import { INVOICE_PDF_TRANSLATIONS } from "../pdf-i18n-translations/pdf-translations";

/**
 * A label the PDF prints outside the items table: the seller's and buyer's headings
 * ("Seller" / "Buyer", the Stripe template's "Bill to"), the amount to pay ("To pay",
 * "Amount Due"), the Stripe template's other totals rows ("Subtotal", "Total"), the
 * default template's lines under the amount to pay ("Paid", "Left to pay", "Amount in
 * words"), the payment due date ("Payment date", "Date due"), the issue date, the Stripe
 * template's invoice number, the captions under the signature lines, and the default
 * template's number column heading ("No") and VAT summary rate heading and total row
 * ("VAT rate", "Total"). It is the user's
 * typed label, or the template's own in the PDF language, so an untouched invoice stays
 * translated.
 */
export function getPdfLabel({ invoiceData, label }: GetPdfLabelArgs) {
  const typedLabel = invoiceData[PDF_LABEL_TEXT_FIELDS[label]]?.trim() ?? "";

  if (typedLabel) {
    return typedLabel;
  }

  const t = INVOICE_PDF_TRANSLATIONS[invoiceData.language];
  const isStripe = invoiceData.template === "stripe";

  switch (label) {
    case "seller": {
      // the Stripe template prints the seller without a heading
      return t.seller.name;
    }
    case "buyer": {
      return isStripe ? t.stripe.billTo : t.buyer.name;
    }
    case "amountDue": {
      return isStripe ? t.stripe.amountDue : t.paymentTotals.toPay;
    }
    // the totals rows only the Stripe template prints
    case "subtotal": {
      return t.stripe.subtotal;
    }
    case "totalExcludingTax": {
      return t.stripe.totalExcludingTax;
    }
    case "total": {
      return t.stripe.total;
    }
    case "dueDate": {
      return isStripe ? t.stripe.dateDue : t.paymentInfo.paymentDate;
    }
    case "dateOfIssue": {
      return isStripe ? t.stripe.dateOfIssue : t.dateOfIssue;
    }
    // only the Stripe template prints it; the default template prints the invoice
    // number's own label (`invoiceNumberObject.label`)
    case "invoiceNumber": {
      return t.stripe.invoiceNumber;
    }
    // only the default template prints the lines under the amount to pay
    case "paid": {
      return t.paymentTotals.paid;
    }
    case "leftToPay": {
      return t.paymentTotals.leftToPay;
    }
    case "amountInWords": {
      return t.paymentTotals.amountInWords;
    }
    // only the default template prints the signature lines
    case "personAuthorizedToReceive": {
      return t.personAuthorizedToReceive;
    }
    case "personAuthorizedToIssue": {
      return t.personAuthorizedToIssue;
    }
    // only the default template prints the number column and the VAT summary table
    case "itemNumber": {
      return t.invoiceItemsTable.no;
    }
    case "vatSummaryRate": {
      return t.vatSummaryTable.vatRate({
        customTaxLabel: invoiceData.taxLabelText || "VAT",
      });
    }
    case "vatSummaryTotal": {
      return t.vatSummaryTable.total;
    }
  }
}

/** The label an empty field prints, for the form's placeholder and help line. */
export function getDefaultPdfLabel({
  invoiceData,
  label,
}: GetDefaultPdfLabelArgs) {
  const defaultLabel = getPdfLabel({
    invoiceData: { ...invoiceData, ...NO_TYPED_LABELS },
    label,
  });

  // the catalog's break marks only matter in the PDF
  return defaultLabel.split(SOFT_HYPHEN).join("").replace(/\s+/g, " ").trim();
}

/**
 * The label printed before one of the seller's bank details: the seller's own typed label
 * ("IBAN", "Sort code"), or the PDF language's ("Account Number", "Nr konta"). The label
 * belongs to the seller, so a saved seller keeps it on every invoice it's used on.
 */
export function getBankDetailLabel({
  seller,
  language,
  detail,
}: GetBankDetailLabelArgs) {
  const typedLabel = seller[BANK_DETAIL_LABEL_FIELDS[detail]]?.trim() ?? "";

  if (typedLabel) {
    return typedLabel;
  }

  return INVOICE_PDF_TRANSLATIONS[language].seller[detail];
}

/**
 * The label the default template prints before the seller's or buyer's email: their own
 * typed label ("Contact", "E-mail"), or the PDF language's ("Email"). Like the bank labels
 * it belongs to the seller or buyer, so a saved one keeps it on every invoice.
 */
export function getEmailLabel({ party, contact, language }: GetEmailLabelArgs) {
  const typedLabel = contact.emailLabelText?.trim() ?? "";

  if (typedLabel) {
    return typedLabel;
  }

  return INVOICE_PDF_TRANSLATIONS[language][party].email;
}

interface GetEmailLabelArgs {
  /** Whose email it is, which picks the catalog's label. */
  party: "seller" | "buyer";
  /** The seller's or buyer's typed label, which may be missing on older data. */
  contact: Partial<Pick<SellerData | BuyerData, "emailLabelText">>;
  /** The invoice's PDF language, for the default label. */
  language: InvoiceData["language"];
}

/** The seller field that holds each bank detail's typed label. */
const BANK_DETAIL_LABEL_FIELDS = {
  accountNumber: "accountNumberLabelText",
  swiftBic: "swiftBicLabelText",
} as const satisfies Record<string, keyof SellerData>;

/** One of the seller's bank details whose label can be renamed. */
type BankDetail = keyof typeof BANK_DETAIL_LABEL_FIELDS;

interface GetBankDetailLabelArgs {
  /** The seller's typed labels, either of which may be missing on older data. */
  seller: Partial<
    Pick<SellerData, (typeof BANK_DETAIL_LABEL_FIELDS)[BankDetail]>
  >;
  /** The invoice's PDF language, for the default label. */
  language: InvoiceData["language"];
  /** Which bank detail's label to resolve. */
  detail: BankDetail;
}

/** The invoice field that holds each label's typed text. */
export const PDF_LABEL_TEXT_FIELDS = {
  seller: "sellerHeadingLabel",
  buyer: "buyerHeadingLabel",
  amountDue: "amountDueLabel",
  subtotal: "subtotalLabel",
  totalExcludingTax: "totalExcludingTaxLabel",
  total: "totalLabel",
  paid: "paidLabel",
  leftToPay: "leftToPayLabel",
  amountInWords: "amountInWordsLabel",
  dueDate: "dueDateLabel",
  dateOfIssue: "dateOfIssueLabel",
  invoiceNumber: "invoiceNumberLabel",
  personAuthorizedToReceive: "personAuthorizedToReceiveLabel",
  personAuthorizedToIssue: "personAuthorizedToIssueLabel",
  itemNumber: "itemNumberColumnLabel",
  vatSummaryRate: "vatSummaryRateLabel",
  vatSummaryTotal: "vatSummaryTotalLabel",
} as const satisfies Record<string, keyof InvoiceData>;

const NO_TYPED_LABELS = {
  sellerHeadingLabel: "",
  buyerHeadingLabel: "",
  amountDueLabel: "",
  subtotalLabel: "",
  totalExcludingTaxLabel: "",
  totalLabel: "",
  paidLabel: "",
  leftToPayLabel: "",
  amountInWordsLabel: "",
  dueDateLabel: "",
  dateOfIssueLabel: "",
  invoiceNumberLabel: "",
  personAuthorizedToReceiveLabel: "",
  personAuthorizedToIssueLabel: "",
  itemNumberColumnLabel: "",
  vatSummaryRateLabel: "",
  vatSummaryTotalLabel: "",
} as const satisfies Record<(typeof PDF_LABEL_TEXT_FIELDS)[PdfLabel], string>;

/** A label outside the items table that the user can rename. */
export type PdfLabel = keyof typeof PDF_LABEL_TEXT_FIELDS;

interface GetPdfLabelArgs {
  /**
   * The invoice's language, template and typed labels, and its tax label, which names the
   * VAT summary's rate heading ("GST rate").
   */
  invoiceData: Pick<
    InvoiceData,
    "language" | "template" | (typeof PDF_LABEL_TEXT_FIELDS)[PdfLabel]
  > &
    Partial<Pick<InvoiceData, "taxLabelText">>;
  /** Which label to resolve. */
  label: PdfLabel;
}

interface GetDefaultPdfLabelArgs {
  /**
   * The invoice's language and template, and its tax label for the VAT summary's rate
   * heading; any typed label is ignored.
   */
  invoiceData: Pick<InvoiceData, "language" | "template"> &
    Partial<Pick<InvoiceData, "taxLabelText">>;
  /** Which label's default to describe. */
  label: PdfLabel;
}
