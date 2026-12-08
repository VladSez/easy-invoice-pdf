import { Check, Info } from "lucide-react";

import { cn } from "@/lib/utils";

import { EnglishInvoicePdf } from "./english-invoice-pdf";
import { CARD, MockField, MockSectionTitle } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/contractor-invoice-template`: a US contractor billing hours and a
 * flat fee in dollars, no tax. 32.5 hrs × 85.00 = 2,762.50, plus 350.00, makes 3,112.50
 * USD. The default template prints bare amounts with the currency code after the
 * total; only the Stripe-style one prints the $ sign.
 */
export const CONTRACTOR_STORY_ART = {
  steps: {
    "contractor-hours": ContractorHoursArt,
    "contractor-usd-dates": ContractorUsdDatesArt,
    "contractor-sales-tax": ContractorSalesTaxArt,
    "contractor-tax-id": ContractorTaxIdArt,
  },
  heroScenes: {
    "contractor-hours-pdf": ContractorHeroScene,
  },
  features: {
    "contractor-checklist": ContractorChecklistArt,
  },
} as const satisfies StoryArtModule;

/** USD and a US date format set in the form, beside the PDF billing the hours. */
function ContractorHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="Currency" value="USD $ Dollar" isSelect />
          <MockField label="Date Format" value="MM/DD/YYYY" isSelect />
        </div>
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Invoice Items" isOpen />
        <MockField label="Name of goods/service" value="Website build" />
        <div className="grid grid-cols-3 gap-2.5">
          <MockField label="Qty" value="32.5" isFocused />
          <MockField label="Unit" value="hrs" />
          <MockField label="Net price" value="85.00" />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <EnglishInvoicePdf
          number="2026-014"
          issued="03/20/2026"
          secondDate={{ label: "Payment due", value: "04/03/2026" }}
          seller={{
            name: "Dana Ortiz",
            address: "418 Elm St, Austin, TX 78701",
            email: "dana@ortiz.dev",
          }}
          buyer={{
            name: "Lone Star Outfitters LLC",
            address: "900 Congress Ave, Austin, TX 78701",
            email: "ap@lonestar.co",
          }}
          lines={CONTRACTOR_LINES}
          sum="3,112.50"
          toPay="3,112.50 USD"
          inWords="three thousand one hundred twelve USD 50/100"
          highlightLine={0}
          highlightClassName="bg-teal-100"
        />
      </div>
    </div>
  );
}

/** Hours, rate and amount per line, and the total the form adds up. */
function ContractorHoursArt() {
  return (
    <div className={cn(CARD, "flex max-w-[460px] flex-col gap-3 p-5")}>
      <div className="grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] gap-2 text-[11px] font-semibold tracking-wide text-slate-500">
        <span>ITEM</span>
        <span>HOURS</span>
        <span>RATE</span>
        <span className="text-right">AMOUNT</span>
      </div>
      {HOURS_ROWS.map((row) => {
        return (
          <div
            key={row.item}
            className="grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] items-center gap-2 text-sm"
          >
            <span className="truncate">{row.item}</span>
            <span>{row.hours}</span>
            <span>{row.rate}</span>
            <b className="text-right">{row.amount}</b>
          </div>
        );
      })}
      <div className="h-px bg-gray-200" />
      <div className="flex justify-between rounded-lg bg-teal-50 px-2.5 py-2 text-[15px] shadow-[inset_0_0_0_1px_rgba(20,184,166,.35)]">
        <span>Total, calculated</span>
        <b>3,112.50 USD</b>
      </div>
    </div>
  );
}

/** The currency and date format pickers, and two of the date formats a US client reads. */
function ContractorUsdDatesArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2 sm:items-center">
      <div className={cn(CARD, "flex flex-col gap-2.5 p-[18px]")}>
        <MockField label="Currency" value="USD $ Dollar" isSelect />
        <MockField label="Date Format" value="MM/DD/YYYY" isSelect />
      </div>
      <div className="flex flex-col gap-2">
        <DateSample format="MM/DD/YYYY" date="03/20/2026" />
        <DateSample format="MMMM D, YYYY" date="March 20, 2026" />
      </div>
    </div>
  );
}

/** The tax label renamed to Sales Tax, and a rate of 0 for plain amounts. */
function ContractorSalesTaxArt() {
  return (
    <div className={cn(CARD, "flex max-w-[440px] flex-col gap-3.5 p-5")}>
      <MockSectionTitle title="Invoice Items" isOpen />
      <MockField label="Tax label" value="Sales Tax" />
      <MockField label="Sales Tax rate" value="0" isFocused />
      <div className="text-xs text-slate-600">
        A rate of 0 gives plain amounts. The In PDF switches only hide columns;
        the total still includes any tax.
      </div>
    </div>
  );
}

/** The tax number hidden on the invoice, and where the tax ID goes instead. */
function ContractorTaxIdArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2 sm:items-center">
      <div className={cn(CARD, "flex flex-col gap-3 p-[18px]")}>
        <span className="text-sm font-semibold text-slate-900">
          Seller Information
        </span>
        <MockField label="Name" value="Dana Ortiz" />
        <MockSwitch label="Show Tax Number in PDF" />
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <PaperNote title="Invoice" body="Name, address, work, total" />
        <PaperNote title="W-9, sent once" body="SSN or EIN for the 1099-NEC" />
      </div>
    </div>
  );
}

/** What a contractor invoice needs, as a checklist, and the 1099 note under it. */
function ContractorChecklistArt() {
  return (
    <div>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
        {CHECKLIST.map((item) => {
          return (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-[14px] bg-neutral-100 px-[18px] py-4 text-[15px] leading-normal"
            >
              <Check
                className="mt-[3px] size-4 flex-none"
                strokeWidth={2.4}
                aria-hidden="true"
              />
              {item}
            </li>
          );
        })}
      </ul>
      <p className="m-0 mt-3 flex items-start gap-2.5 rounded-[14px] border border-neutral-200 px-[18px] py-4 text-sm leading-relaxed text-neutral-700">
        <Info
          className="mt-0.5 size-4 flex-none"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          There is no special 1099 invoice. You send an ordinary invoice, and
          the client files a 1099-NEC from its own records. This is not
          accounting software and makes no tax guarantees.
        </span>
      </p>
    </div>
  );
}

interface DateSampleProps {
  /** The date format picked in the form, e.g. `MM/DD/YYYY`. */
  format: string;
  date: string;
}

/** One date format, and how the PDF prints a date in it. */
function DateSample({ format, date }: DateSampleProps) {
  return (
    <div className="rounded-[10px] bg-white px-4 py-3.5 text-[13px] text-slate-600 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
      {format}
      <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
        {date}
      </div>
    </div>
  );
}

interface MockSwitchProps {
  label: string;
}

/** One of the form's In PDF switches, drawn off. */
function MockSwitch({ label }: MockSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-3 text-[13px] text-gray-900">
      {label}
      <span className="relative h-5 w-[34px] flex-none rounded-full bg-slate-200">
        <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)]" />
      </span>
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

const CONTRACTOR_LINES = [
  {
    name: "Website build",
    qty: "32.5",
    unit: "hrs",
    price: "85.00",
    amount: "2,762.50",
  },
  {
    name: "Hosting setup (flat fee)",
    qty: "1",
    unit: "job",
    price: "350.00",
    amount: "350.00",
  },
];

const HOURS_ROWS = [
  { item: "Website build", hours: "32.5", rate: "85.00", amount: "2,762.50" },
  { item: "Hosting setup", hours: "1 job", rate: "350.00", amount: "350.00" },
] as const;

const CHECKLIST = [
  "Your name or business, address and email",
  "The client's name and billing address",
  "A unique invoice number and the issue date",
  "The dates the work covers",
  "Each line of work: hours, rate and amount",
  "The total, the due date and how to pay you",
] as const;
