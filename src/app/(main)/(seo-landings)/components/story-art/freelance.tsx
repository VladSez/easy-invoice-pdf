import { Link2, QrCode } from "lucide-react";

import { cn } from "@/lib/utils";

import { StoryComparisonTable } from "./comparison-table";
import { EnglishInvoicePdf } from "./english-invoice-pdf";
import { CARD, MockField, MockSectionTitle } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/freelance-invoice-template`: a freelancer in Lisbon billing a monthly
 * retainer plus extra hours to a client in Oslo, in euros with English labels. 3,200.00
 * plus 6 × 75.00 makes 3,650.00.
 */
export const FREELANCE_STORY_ART = {
  steps: {
    "freelance-saved": FreelanceSavedArt,
    "freelance-abroad": FreelanceAbroadArt,
    "freelance-get-paid": FreelanceGetPaidArt,
    "freelance-share-link": FreelanceShareLinkArt,
  },
  heroScenes: {
    "freelance-retainer-pdf": FreelanceHeroScene,
  },
  features: {
    "freelance-comparison": FreelanceComparisonArt,
  },
} as const satisfies StoryArtModule;

/** A saved buyer picked in the form, beside the retainer invoice it fills in. */
function FreelanceHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="Buyer Information" isOpen />
        <MockField
          label="Saved buyers"
          value="Fjord Studio AS"
          isSelect
          isFocused
        />
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="Currency" value="EUR € Euro" isSelect />
          <MockField label="PDF language" value="English" isSelect />
        </div>
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Invoice Items" isOpen />
        <MockField
          label="Name of goods/service"
          value="November retainer: product design"
        />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <EnglishInvoicePdf
          number="11/2026"
          issued="2026-11-30"
          secondDate={{ label: "Payment due", value: "2026-12-14" }}
          seller={{
            name: "Marta Silva",
            address: "Rua das Flores 21, 1200-195 Lisboa",
            email: "marta@silva.design",
          }}
          buyer={{
            name: "Fjord Studio AS",
            address: "Storgata 8, 0155 Oslo, Norway",
            email: "post@fjord.studio",
          }}
          lines={RETAINER_LINES}
          sum="3,650.00"
          toPay="3,650.00 EUR"
          inWords="three thousand six hundred fifty EUR 00/100"
        />
      </div>
    </div>
  );
}

/** Next month's invoice, already filled in from what this browser kept. */
function FreelanceSavedArt() {
  return (
    <div className={cn(CARD, "flex max-w-[440px] flex-col gap-3 p-5")}>
      <div className="grid grid-cols-2 gap-2.5">
        <MockField label="Invoice number" value="12/2026" isFocused />
        <MockField label="Date of issue" value="2026-12-31" />
      </div>
      <MockField label="Seller" value="Marta Silva · saved" isSelect />
      <MockField label="Buyer" value="Fjord Studio AS · saved" isSelect />
      <div className="text-xs text-slate-600">
        Stored in this browser only. Nothing is uploaded.
      </div>
    </div>
  );
}

/** Two clients from the same profile: euros for one, dollars for the other. */
function FreelanceAbroadArt() {
  return (
    <div className="grid w-full max-w-[520px] grid-cols-2 gap-3">
      {CLIENTS.map((client) => {
        return (
          <div
            key={client.buyer}
            className="rounded bg-white p-3.5 text-[9px] leading-normal text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
          >
            <div className="text-[11px] font-bold">
              Invoice No. of: {client.number}
            </div>
            <div>
              Buyer: <b>{client.buyer}</b>
            </div>
            <div className="mt-2 font-bold underline">
              To pay: {client.toPay}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The bank details for a wire, and the payment link printed as a QR code. */
function FreelanceGetPaidArt() {
  return (
    <div className="flex w-full max-w-[520px] flex-wrap items-center gap-4">
      <div
        className={cn(
          CARD,
          "flex min-w-0 flex-[1.4_1_220px] flex-col gap-2.5 p-[18px]",
        )}
      >
        <MockField
          label="Account Number"
          value="PT50 0002 0123 1234 5678 9015 4"
        />
        <MockField label="SWIFT/BIC" value="CGDIPTPL" />
        <MockField
          label="QR code"
          value="https://pay.example/marta"
          isFocused
        />
      </div>
      <div className="flex flex-none flex-col items-center gap-1.5 rounded-xl bg-white p-3.5 text-[11px] text-slate-600 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
        <QrCode className="size-24 text-neutral-900" strokeWidth={1.4} />
        Printed on the PDF
      </div>
    </div>
  );
}

/** The share box: the whole invoice in one link. */
function FreelanceShareLinkArt() {
  return (
    <div className={cn(CARD, "flex max-w-[460px] flex-col gap-3 p-5")}>
      <span className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
        <Link2 className="size-4" strokeWidth={2.2} />
        Share invoice
      </span>
      <div className="flex gap-2">
        <span className="min-w-0 flex-1 truncate rounded-md border border-gray-300 bg-white px-2.5 py-[7px] text-[13px] text-slate-600">
          easyinvoicepdf.com/?data=N4IgLgpgzg
        </span>
        <span className="inline-flex flex-none items-center rounded-md bg-neutral-900 px-3.5 text-[13px] text-white">
          Copy
        </span>
      </div>
      <div className="text-xs text-slate-600">
        Anyone with the link can view and download the PDF.
      </div>
    </div>
  );
}

/** The generator set against an invoicing app with an account. */
function FreelanceComparisonArt() {
  return (
    <StoryComparisonTable
      variant="versus"
      columns={[
        {
          title: "EasyInvoicePDF",
          subtitle: "Free generator, in your browser",
        },
        { title: "Invoicing app", subtitle: "Account and subscription" },
      ]}
      rows={COMPARISON_ROWS}
      cta={{
        href: "/",
        label: "Create an invoice",
        slug: "freelance-invoice-template",
      }}
    />
  );
}

const RETAINER_LINES = [
  {
    name: "November retainer: product design",
    qty: "1",
    price: "3,200.00",
    amount: "3,200.00",
  },
  {
    name: "Extra hours: onboarding flow",
    qty: "6",
    price: "75.00",
    amount: "450.00",
  },
];

const CLIENTS = [
  { number: "11/2026", buyer: "Fjord Studio AS", toPay: "3,650.00 EUR" },
  { number: "11/2026-B", buyer: "Maple Labs Inc.", toPay: "$1,980.00" },
] as const;

const COMPARISON_ROWS = [
  { feature: "Account", first: "None", second: "Required", better: "first" },
  {
    feature: "Monthly fee",
    first: "None",
    second: "Often, past a free tier",
    better: "first",
  },
  {
    feature: "Invoice data",
    first: "Your browser only",
    second: "Vendor's servers",
    better: "first",
  },
  // the one row an app wins, marked as such
  {
    feature: "Payment tracking",
    first: "No",
    second: "Usually",
    better: "second",
  },
  {
    feature: "Open source",
    first: "AGPL-3.0",
    second: "Rarely",
    better: "first",
  },
] as const;
