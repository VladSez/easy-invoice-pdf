import { cn } from "@/lib/utils";

import { StoryComparisonTable } from "./comparison-table";
import { EnglishInvoicePdf } from "./english-invoice-pdf";
import { CARD, MockField, MockSectionTitle } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/us-invoice-template`: a developer in Warsaw billing a San Francisco
 * client for a fixed-price sprint, in dollars, no tax. 1 × 4,800.00 = 4,800.00 USD. The
 * default template prints bare amounts with the currency code after the total; only the
 * Stripe-style one prints the $ sign.
 */
export const US_STORY_ART = {
  steps: {
    "us-usd-dates": UsUsdDatesArt,
    "us-sales-tax": UsSalesTaxArt,
    "us-from-abroad": UsFromAbroadArt,
    "us-get-paid": UsGetPaidArt,
  },
  heroScenes: {
    "us-usd-pdf": UsHeroScene,
  },
  features: {
    "us-uk-comparison": UsUkComparisonArt,
  },
} as const satisfies StoryArtModule;

/** USD and a US date format set in the form, beside the PDF they make. */
function UsHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="Currency" value="USD $ Dollar" isSelect />
          <MockField
            label="Date Format"
            value="MM/DD/YYYY"
            isSelect
            isFocused
          />
        </div>
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Invoice Items" isOpen />
        <MockField label="Name of goods/service" value="Mobile app sprint" />
        <div className="grid grid-cols-3 gap-2.5">
          <MockField label="Qty" value="1" />
          <MockField label="Net price" value="4,800.00" />
          <MockField label="Sales Tax" value="0" />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <EnglishInvoicePdf
          number="2026-018"
          issued="03/20/2026"
          secondDate={{ label: "Payment due", value: "04/19/2026" }}
          seller={{
            name: "Marta Kowalska",
            address: "ul. Długa 5, 00-238 Warsaw, Poland",
            email: "marta@kowalska.dev",
          }}
          buyer={{
            name: "Brightline Labs Inc.",
            address: "500 Howard St, San Francisco, CA 94105",
            email: "ap@brightline.io",
          }}
          lines={US_LINES}
          sum="4,800.00"
          toPay="4,800.00 USD"
          inWords="four thousand eight hundred USD 00/100"
          highlightLine={0}
          highlightClassName="bg-orange-100"
        />
      </div>
    </div>
  );
}

/** The currency and date format pickers, and two of the date formats a US client reads. */
function UsUsdDatesArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2 sm:items-center">
      <div className={cn(CARD, "flex flex-col gap-2.5 p-[18px]")}>
        <MockField label="Currency" value="USD $ Dollar" isSelect />
        <MockField label="Date Format" value="MM/DD/YYYY" isSelect isFocused />
      </div>
      <div className="flex flex-col gap-2">
        <Sample caption="MM/DD/YYYY" value="03/20/2026" />
        <Sample caption="MMMM D, YYYY" value="March 20, 2026" />
      </div>
    </div>
  );
}

/** The tax label renamed to Sales Tax, with a rate of 0 for untaxed services. */
function UsSalesTaxArt() {
  return (
    <div className={cn(CARD, "flex max-w-[440px] flex-col gap-3.5 p-5")}>
      <MockSectionTitle title="Invoice Items" isOpen />
      <MockField label="Tax label" value="Sales Tax" isFocused />
      <MockField label="Sales Tax" value="0" />
      <div className="text-xs text-slate-600">
        The label is printed on the PDF too, in the tax columns and the summary.
      </div>
    </div>
  );
}

/** What goes on the invoice from abroad, and what goes to the client once instead. */
function UsFromAbroadArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2 sm:items-center">
      <div className={cn(CARD, "flex flex-col gap-3 p-[18px]")}>
        <span className="text-sm font-semibold text-slate-900">
          Seller Information
        </span>
        <MockField label="Name" value="Marta Kowalska" />
        <MockField label="Tax ID" value="PL5260001246" isFocused />
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <PaperNote title="Invoice" body="Work, total in USD, how to pay" />
        <PaperNote
          title="W-8BEN, every 3 years"
          body="Your foreign status, not on the invoice"
        />
      </div>
    </div>
  );
}

/** Bank details for a US payer, and a due date 30 days out. */
function UsGetPaidArt() {
  return (
    <div className={cn(CARD, "flex max-w-[460px] flex-col gap-3 p-5")}>
      <MockSectionTitle title="Seller Information" isOpen />
      <MockField label="Account Number" value="Routing 021000021, acct 1234" />
      <MockField label="SWIFT/BIC number" value="CHASUS33" />
      <div className="grid grid-cols-2 gap-2.5">
        <MockField label="Payment method" value="ACH or wire" />
        <MockField label="Payment due" value="04/19/2026" isFocused />
      </div>
    </div>
  );
}

/** The same invoice set up for a US client and for a UK one. */
function UsUkComparisonArt() {
  return (
    <StoryComparisonTable
      variant="peer"
      columns={[
        { title: "US client", subtitle: "Dollars and sales tax" },
        { title: "UK client", subtitle: "Pounds and VAT" },
      ]}
      rows={US_UK_ROWS}
    />
  );
}

interface SampleProps {
  caption: string;
  value: string;
}

/** A small card with a caption over one printed value. */
function Sample({ caption, value }: SampleProps) {
  return (
    <div className="rounded-[10px] bg-white px-4 py-3.5 text-[13px] text-slate-600 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
      {caption}
      <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
        {value}
      </div>
    </div>
  );
}

interface PaperNoteProps {
  title: string;
  body: string;
}

/** A small card naming a document and what goes on it. */
function PaperNote({ title, body }: PaperNoteProps) {
  return (
    <div className="rounded-[10px] bg-white px-3.5 py-3 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
      <b>{title}</b>
      <div className="text-[13px] text-neutral-600">{body}</div>
    </div>
  );
}

const US_LINES = [
  {
    name: "Mobile app sprint, March 1-14",
    qty: "1",
    price: "4,800.00",
    amount: "4,800.00",
  },
];

const US_UK_ROWS = [
  { feature: "Currency", first: "USD", second: "GBP" },
  { feature: "Date format", first: "MM/DD/YYYY", second: "DD/MM/YYYY" },
  {
    feature: "Tax",
    first: "Sales tax, set by the state",
    second: "VAT 20%, if registered",
  },
  {
    feature: "Tax number on the invoice",
    first: "Optional (EIN)",
    second: "VAT number, if registered",
  },
  { feature: "Blank PDF", first: "US Letter", second: "A4" },
  {
    feature: "Usual payment",
    first: "ACH or wire, Net 30",
    second: "Bank transfer, 30 days",
  },
] as const;
