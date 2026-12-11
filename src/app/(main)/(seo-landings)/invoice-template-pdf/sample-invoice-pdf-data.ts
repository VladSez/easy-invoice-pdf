import { calculateInvoiceTotal } from "@/app/(main)/(app)/components/invoice-form/utils/calculate-invoice-total";
import { calculateItemTotals } from "@/app/(main)/(app)/components/invoice-form/utils/calculate-item-totals";
import { type InvoiceData, type InvoiceItemData } from "@/app/schema";

// Declared before the data below, which calls `sampleItem` while the module loads.

/** Sales tax on every line, as a percentage. */
const SAMPLE_SALES_TAX_RATE = 8;

const SAMPLE_ITEMS = [
  sampleItem({
    name: "Website redesign (5 pages)",
    amount: 1,
    unit: "project",
    netPrice: 2400,
  }),
  sampleItem({
    name: "Copywriting",
    amount: 12,
    unit: "hours",
    netPrice: 75,
  }),
  sampleItem({
    name: "Hosting setup and launch",
    amount: 1,
    unit: "service",
    netPrice: 150,
  }),
];

/**
 * The filled-in example behind the sample invoice PDFs on `/invoice-template-pdf`, for
 * searchers who want to see a finished invoice ("sample invoice pdf", "pdf invoice
 * example") rather than a blank one.
 *
 * A US freelancer billing in dollars with sales tax, since that is who searches for it.
 * Every name, address, email and number is fictional (example.com addresses, zeroed bank
 * details): the file is public and linked from the page. The dates and the invoice number
 * are fixed, so the PDF is the same on every build.
 */
export const SAMPLE_INVOICE_PDF_DATA = {
  language: "en",
  dateFormat: "MMMM D, YYYY",
  currency: "USD",

  invoiceNumberObject: {
    label: "Invoice No.:",
    value: "2026-014",
  },

  dateOfIssue: "2026-11-02",
  dateOfServiceStart: "2026-10-01",
  dateOfService: "2026-10-31",
  paymentDue: "2026-12-02",

  servicePeriodFieldIsVisible: true,
  dateOfServiceFieldIsVisible: false,
  servicePeriodLabelText: "Service period",
  dateOfServiceLabelText: "Date of service",

  invoiceType: "",
  invoiceTypeFieldIsVisible: false,

  seller: {
    name: "Jordan Lee Design",
    address: "100 Example Street, Suite 2\nPortland, OR 97201",

    vatNo: "",
    vatNoLabelText: "Tax ID",
    vatNoFieldIsVisible: false,

    email: "jordan@example.com",
    emailFieldIsVisible: true,
    emailLabelText: "",

    accountNumber: "Routing 000000000, Account 0000000000",
    accountNumberFieldIsVisible: true,

    swiftBic: "",
    swiftBicFieldIsVisible: false,
    accountNumberLabelText: "",
    swiftBicLabelText: "",

    notesFieldIsVisible: false,
  },
  buyer: {
    name: "Northwind Coffee Co.",
    address: "200 Sample Avenue\nSeattle, WA 98101",

    vatNo: "",
    vatNoLabelText: "Tax ID",
    vatNoFieldIsVisible: false,

    email: "accounts@example.com",
    emailFieldIsVisible: true,
    emailLabelText: "",
    notesFieldIsVisible: false,
  },

  items: SAMPLE_ITEMS,
  total: calculateInvoiceTotal(SAMPLE_ITEMS),
  vatTableSummaryIsVisible: false,

  paymentMethod: "Bank transfer",
  paymentMethodFieldIsVisible: true,

  notes: "Thank you for your business. Payment is due within 30 days.",
  notesFieldIsVisible: true,

  qrCodeData: "",
  qrCodeDescription: "",
  qrCodeIsVisible: false,
  paidRowIsVisible: true,
  leftToPayRowIsVisible: true,
  amountInWordsRowIsVisible: true,

  personAuthorizedToReceiveName: "",
  personAuthorizedToReceiveFieldIsVisible: false,
  personAuthorizedToReceiveSignature: "",
  personAuthorizedToIssueName: "",
  personAuthorizedToIssueFieldIsVisible: false,
  personAuthorizedToIssueSignature: "",

  template: "default",
  taxLabelText: "Sales Tax",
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
} satisfies InvoiceData;

interface SampleItemParams {
  /** What the line bills for. */
  name: string;
  /** Quantity. */
  amount: number;
  /** Unit the quantity is counted in. */
  unit: string;
  /** Price per unit before tax. */
  netPrice: number;
}

/**
 * One line of the sample invoice, with its amounts worked out by the same function the
 * form uses, so the PDF's sums always agree with what the app would print.
 */
function sampleItem({
  name,
  amount,
  unit,
  netPrice,
}: SampleItemParams): InvoiceItemData {
  const item = calculateItemTotals({
    invoiceItemNumberIsVisible: true,
    name,
    nameFieldIsVisible: true,
    typeOfGTU: "",
    typeOfGTUFieldIsVisible: false,
    extraCustomColumnValues: [],
    amount,
    amountFieldIsVisible: true,
    unit,
    unitFieldIsVisible: true,
    netPrice,
    netPriceFieldIsVisible: true,
    vat: SAMPLE_SALES_TAX_RATE,
    vatFieldIsVisible: true,
    netAmount: 0,
    netAmountFieldIsVisible: true,
    vatAmount: 0,
    vatAmountFieldIsVisible: true,
    preTaxAmount: 0,
    preTaxAmountFieldIsVisible: false,
    discountType: "percentage",
    discountValue: 0,
    discountLabel: "",
    discountAmount: 0,
  });

  if (!item) {
    throw new Error(`Sample invoice item "${name}" has no totals`);
  }

  return item;
}
