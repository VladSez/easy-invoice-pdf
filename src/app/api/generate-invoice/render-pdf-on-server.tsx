// IMPORTANT: it's fine to use this import directly on server side
// eslint-disable-next-line no-restricted-imports
import { Document, Font, Page, renderToBuffer } from "@react-pdf/renderer";
import type dayjs from "dayjs";

import { PDF_DEFAULT_TEMPLATE_STYLES } from "@/app/(main)/(app)/components/invoice-templates/invoice-pdf-default-template";
import { InvoiceBody } from "@/app/(main)/(app)/components/invoice-templates/invoice-pdf-default-template/invoice-body";
import { INVOICE_PDF_TRANSLATIONS } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import { getInvoiceDefaultNumberValue } from "@/app/constants";
import { type InvoiceData, type SupportedLanguages } from "@/app/schema";
import { env } from "@/env";

import { DEFAULT_INVOICE_TIME_ZONE, nowInTimeZone } from "./invoice-time-zone";
import { SERVER_INVOICE_PDF_FONTS } from "./server-invoice-pdf-fonts";

// Open sans seems to be working fine with EN and PL
const fontFamily = "Open Sans";

// we need to duplicate font registration from /invoice-pdf-template/index.tsx due to some technical limitations, otherwise fonts are not applied in the PDF.
// Registered by file path, not URL, so a cold start reads them from disk instead of the network.
Font.register({
  family: fontFamily,
  fonts: [
    {
      src: SERVER_INVOICE_PDF_FONTS.DEFAULT_TEMPLATE.OPEN_SANS_REGULAR,
    },
    {
      src: SERVER_INVOICE_PDF_FONTS.DEFAULT_TEMPLATE.OPEN_SANS_700,
      fontWeight: 700,
    },
  ],
});

/**
 * This component is used to render the invoice PDF template on the backend
 *
 * It is used to generate the PDF file for the invoice and is DUPLICATED from the frontend component (/invoice-pdf-template/index.tsx), due to technical limitations.
 */
const InvoicePdfTemplateToRenderOnBackend = ({
  invoiceData,
  pageSize,
}: RenderInvoicePdfBufferParams) => {
  const invoiceNumberLabel = invoiceData?.invoiceNumberObject?.label;

  const invoiceNumberValue = invoiceData?.invoiceNumberObject?.value;

  const invoiceNumber = `${invoiceNumberLabel} ${invoiceNumberValue}`;
  const invoiceDocTitle = `${invoiceNumber} | Created with https://easyinvoicepdf.com`;

  return (
    <Document title={invoiceDocTitle}>
      <Page size={pageSize} style={PDF_DEFAULT_TEMPLATE_STYLES.page}>
        <InvoiceBody
          invoiceData={invoiceData}
          styles={PDF_DEFAULT_TEMPLATE_STYLES}
          shouldLocaliseDates={false}
        />
      </Page>
    </Document>
  );
};

interface RenderInvoicePdfBufferParams {
  /** Data for the invoice to be rendered. */
  invoiceData: InvoiceData;
  /**
   * Paper size. A4 by default, which is what the app renders; Letter is for the sample
   * invoice PDF offered to US searchers on `/invoice-template-pdf`.
   */
  pageSize?: "A4" | "LETTER";
}

/**
 * Renders invoice data to a PDF buffer for server-side (backend) usage.
 */
export function renderInvoicePdfBuffer({
  invoiceData,
  pageSize = "A4",
}: RenderInvoicePdfBufferParams) {
  return renderToBuffer(
    <InvoicePdfTemplateToRenderOnBackend
      invoiceData={invoiceData}
      pageSize={pageSize}
    />,
  );
}

/**
 * Returns translated invoice number label based on language.
 *
 * Example:
 * ```typescript
 * const invoiceNumberLabel = translateInvoiceNumberLabel({ language: "en" });
 * // Returns: "Invoice Number:"
 *
 * const invoiceNumberLabel = translateInvoiceNumberLabel({ language: "pl" });
 * // Returns: "Numer faktury:"
 * ```
 *
 * @param language - Supported language key.
 */
const translateInvoiceNumberLabel = ({
  language,
}: {
  language: SupportedLanguages;
}) => {
  const invoiceNumberLabel = `${INVOICE_PDF_TRANSLATIONS[language].invoiceNumber}:`;

  return invoiceNumberLabel;
};

const INVOICE_NET_PRICE = Number(env.INVOICE_NET_PRICE) || 0;

/**
 * Recomputed each call so warm servers do not reuse module-load dates. (to avoid outdated dates in the PDF)
 *
 * @param now - Current time in the invoice's timezone, see {@link nowInTimeZone}.
 */
function getInvoiceDefaultDates(
  now: dayjs.Dayjs,
): Pick<
  InvoiceData,
  "dateOfIssue" | "dateOfService" | "paymentDue" | "dateOfServiceStart"
> {
  const lastDayOfMonth = now.endOf("month").format("YYYY-MM-DD");
  const firstDayOfMonth = now.startOf("month").format("YYYY-MM-DD");

  return {
    dateOfIssue: now.format("YYYY-MM-DD"),
    dateOfServiceStart: firstDayOfMonth,
    dateOfService: lastDayOfMonth,
    // Same as date of service: last day of the month as the default payment due date
    paymentDue: lastDayOfMonth,
  };
}

const ENGLISH_INVOICE_PROD_DATA_BASE = {
  language: "en",
  dateFormat: "YYYY-MM-DD",
  currency: "EUR",

  servicePeriodFieldIsVisible: false,
  dateOfServiceFieldIsVisible: true,
  servicePeriodLabelText: INVOICE_PDF_TRANSLATIONS.en.servicePeriod,
  dateOfServiceLabelText: INVOICE_PDF_TRANSLATIONS.en.dateOfService,

  invoiceType: "Reverse Charge",
  invoiceTypeFieldIsVisible: true,
  seller: {
    name: env.SELLER_NAME,
    address: env.SELLER_ADDRESS,

    vatNo: env.SELLER_VAT_NO,
    vatNoLabelText: "VAT no",
    vatNoFieldIsVisible: true,

    email: env.SELLER_EMAIL,
    emailFieldIsVisible: true,
    emailLabelText: "",
    accountNumber: env.SELLER_ACCOUNT_NUMBER,
    accountNumberFieldIsVisible: true,

    swiftBic: env.SELLER_SWIFT_BIC,
    swiftBicFieldIsVisible: true,
    accountNumberLabelText: "",
    swiftBicLabelText: "",

    notesFieldIsVisible: true,
  },
  buyer: {
    name: env.BUYER_NAME,
    address: env.BUYER_ADDRESS,

    vatNo: env.BUYER_VAT_NO,
    vatNoLabelText: "VAT no",
    vatNoFieldIsVisible: true,

    email: env.BUYER_EMAIL,
    emailFieldIsVisible: true,
    emailLabelText: "",
    notesFieldIsVisible: true,
  },
  items: [
    {
      invoiceItemNumberIsVisible: true,
      name: "Software Development",
      nameFieldIsVisible: true,
      typeOfGTU: "",
      typeOfGTUFieldIsVisible: false,
      extraCustomColumnValues: [],
      amount: 1,
      amountFieldIsVisible: true,
      unit: "service",
      unitFieldIsVisible: true,
      netPrice: INVOICE_NET_PRICE,
      netPriceFieldIsVisible: true,
      vat: "NP",
      vatFieldIsVisible: true,
      netAmount: INVOICE_NET_PRICE,
      netAmountFieldIsVisible: true,
      vatAmount: 0,
      vatAmountFieldIsVisible: true,
      preTaxAmount: INVOICE_NET_PRICE,
      preTaxAmountFieldIsVisible: true,
      discountType: "percentage",
      discountValue: 0,
      discountLabel: "",
      discountAmount: 0,
    },
  ],
  total: INVOICE_NET_PRICE,
  vatTableSummaryIsVisible: true,
  paymentMethod: "wire transfer",
  paymentMethodFieldIsVisible: true,

  notes: "Reverse charge",
  notesFieldIsVisible: true,

  qrCodeData: "",
  qrCodeDescription: "",
  qrCodeIsVisible: true,
  paidRowIsVisible: true,
  leftToPayRowIsVisible: true,
  amountInWordsRowIsVisible: true,

  personAuthorizedToReceiveName: "",
  personAuthorizedToReceiveFieldIsVisible: true,
  personAuthorizedToReceiveSignature: "",
  personAuthorizedToIssueName: "",
  personAuthorizedToIssueFieldIsVisible: true,
  personAuthorizedToIssueSignature: "",

  template: "default",
  taxLabelText: "VAT",
  sellerHeadingLabel: "",
  buyerHeadingLabel: "",
  amountDueLabel: "",
  paidLabel: "",
  leftToPayLabel: "",
  amountInWordsLabel: "",
  dueDateLabel: "",
  dateOfIssueLabel: "",
  personAuthorizedToReceiveLabel: "",
  personAuthorizedToIssueLabel: "",
  invoiceNumberLabel: "",
  itemNumberColumnLabel: "",
  vatSummaryRateLabel: "",
  vatSummaryTotalLabel: "",
  nameColumnLabel: "",
  quantityColumnLabel: "",
  unitColumnLabel: "",
  unitPriceColumnLabel: "",
  netAmountColumnLabel: "",
  vatAmountColumnLabel: "",
  grossAmountColumnLabel: "",
  stripeAmountColumnLabel: "",
  customColumnLabel: "",
  extraCustomColumns: [],
} satisfies Omit<
  InvoiceData,
  | "dateOfIssue"
  | "dateOfService"
  | "paymentDue"
  | "dateOfServiceStart"
  | "invoiceNumberObject"
>;

/**
 * **NOTE: Used only on server side**
 *
 * Returns **English invoice data** with current default dates.
 *
 * Spreads ENGLISH_INVOICE_PROD_DATA_BASE and injects freshly computed date fields
 * using getInvoiceDefaultDates() on each call, ensuring no stale data due to
 * serverless warm starts.
 *
 * @param now - The run's single timestamp, already in the invoice's timezone
 *   (see {@link nowInTimeZone}). Taken as an argument rather than read here so
 *   the PDF dates, the Drive folder and the notification text all come from the
 *   same instant, even when the run straddles local midnight.
 */
export function getEnglishInvoiceRealData({ now }: { now: dayjs.Dayjs }) {
  return {
    ...ENGLISH_INVOICE_PROD_DATA_BASE,
    ...getInvoiceDefaultDates(now), // IMPORTANT: recomputed each call so warm servers do not reuse module-load dates (to avoid outdated dates in the PDF)
    invoiceNumberObject: {
      label: "Invoice No. of:",
      value: getInvoiceDefaultNumberValue(now),
    },
  } as const satisfies InvoiceData;
}

/**
 * **NOTE: Used only on server side**
 *
 * Returns **Polish invoice data** with current default dates.
 *
 * Spreads English invoice data and injects freshly computed **date fields**
 * using getInvoiceDefaultDates() on each call, ensuring no stale data due to
 * serverless warm starts.
 *
 * @param englishInvoiceData - English invoice data to spread.
 */
export function getPolishInvoiceRealData(englishInvoiceData: InvoiceData) {
  return {
    ...englishInvoiceData,
    language: "pl",
    // INFO: below we override some field translations for the Polish invoice data
    invoiceType: "Odwrotne obciążenie",
    // the date labels are stored on the invoice, so the English ones would carry over
    servicePeriodLabelText: INVOICE_PDF_TRANSLATIONS.pl.servicePeriod,
    dateOfServiceLabelText: INVOICE_PDF_TRANSLATIONS.pl.dateOfService,
    invoiceNumberObject: {
      label: translateInvoiceNumberLabel({ language: "pl" }),
      value:
        englishInvoiceData.invoiceNumberObject?.value ??
        // Defensive fallback: `getEnglishInvoiceRealData` always sets this.
        getInvoiceDefaultNumberValue(nowInTimeZone(DEFAULT_INVOICE_TIME_ZONE)),
    },
    buyer: {
      ...englishInvoiceData.buyer,
      vatNoLabelText: "NIP",
    },
    seller: {
      ...englishInvoiceData.seller,
      vatNoLabelText: "NIP",
    },
  } as const satisfies InvoiceData;
}
