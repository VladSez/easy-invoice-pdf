import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { StoryComparisonTable } from "./comparison-table";
import { CARD, MockField, MockSectionTitle } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/proforma-invoice-generator`: a quote on the Stripe-style template,
 * retitled Proforma Invoice. 2,000 × $8.20 plus $2,000.00 freight makes $18,400.00.
 */
export const PROFORMA_STORY_ART = {
  steps: {
    "proforma-title": ProformaTitleArt,
    "proforma-validity": ProformaValidityArt,
    "proforma-currency-tax": ProformaCurrencyTaxArt,
    "proforma-to-invoice": ProformaToInvoiceArt,
  },
  heroScenes: {
    "proforma-stripe-pdf": ProformaHeroScene,
  },
  features: {
    "proforma-vs-tax-invoice": ProformaVsTaxInvoiceArt,
  },
} as const satisfies StoryArtModule;

/** The renamed title and the header notes beside the Stripe-style proforma. */
function ProformaHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <MockField
          label="Invoice number label"
          value="Proforma Invoice"
          isFocused
        />
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="Invoice number" value="PI-2026-007" />
          <MockField label="Currency" value="USD $ Dollar" isSelect />
        </div>
        <MockField
          label="Header notes"
          value="Valid for 30 days. Not a tax invoice."
        />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <StripeProformaPdf />
      </div>
    </div>
  );
}

/** The label field, and the title it prints on the Stripe-style template. */
function ProformaTitleArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center">
      <div className={cn(CARD, "flex flex-col gap-2.5 p-[18px]")}>
        <MockField
          label="Invoice number label"
          value="Proforma Invoice"
          isFocused
        />
        <div className="text-xs text-slate-600">Was: Invoice</div>
      </div>
      <div className="rounded border-t-4 border-amber-400 bg-white p-[18px] text-[10px] shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <div className="inline-block bg-pink-100 px-1 text-[22px] font-bold tracking-tight">
          Proforma Invoice
        </div>
        <div className="mt-2 text-slate-500">
          Invoice number <span className="text-neutral-900">PI-2026-007</span>
        </div>
      </div>
    </div>
  );
}

/** The header notes saying how long the quote holds. */
function ProformaValidityArt() {
  return (
    <div className={cn(CARD, "flex max-w-[440px] flex-col gap-3.5 p-5")}>
      <MockField
        label="Header notes"
        value="Valid for 30 days. Not a tax invoice."
        isFocused
      />
      <div className="text-xs text-slate-600">
        Prints under the title, on both templates.
      </div>
    </div>
  );
}

/** A few of the currencies and tax labels a quote can use. */
function ProformaCurrencyTaxArt() {
  return (
    <div className="flex w-full max-w-[520px] flex-col items-center gap-2.5">
      <ul className="m-0 flex list-none flex-wrap justify-center gap-2.5 p-0">
        {CURRENCIES.map((currency) => {
          return (
            <li key={currency} className={CHIP}>
              {currency}
            </li>
          );
        })}
      </ul>
      <ul className="m-0 flex list-none flex-wrap justify-center gap-2.5 p-0">
        {TAX_LABELS.map((label, index) => {
          return (
            <li
              key={label}
              className={cn(CHIP, index === 0 && "bg-pink-100 shadow-none")}
            >
              {label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The proforma and the final invoice made from it, same total. */
function ProformaToInvoiceArt() {
  return (
    <div className="flex w-full max-w-[520px] flex-wrap items-center justify-center gap-3">
      <MiniStripeDoc title="Proforma Invoice" number="PI-2026-007" isFaded />
      <ArrowRight className="size-7 flex-none" strokeWidth={2} />
      <MiniStripeDoc title="Invoice" number="2026-041" />
    </div>
  );
}

/** A proforma set against a tax invoice; both columns are peers here. */
function ProformaVsTaxInvoiceArt() {
  return (
    // two kinds of document rather than a choice of tool, so neither side is marked
    <StoryComparisonTable
      variant="peer"
      columns={[
        { title: "Proforma invoice", subtitle: "An estimate, before the sale" },
        { title: "Tax invoice", subtitle: "The bill, after it" },
      ]}
      rows={COMPARISON_ROWS}
    />
  );
}

/** The Stripe-style template's PDF, titled Proforma Invoice. */
function StripeProformaPdf() {
  return (
    <div className="border-t-4 border-amber-400 bg-white px-6 pb-[30px] pt-[22px] text-[8.5px] leading-normal text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[17px] font-bold tracking-tight">
          Proforma Invoice
        </div>
        <div className="text-[11px] font-bold text-indigo-600">
          Acme Textiles
        </div>
      </div>
      <div className="mt-1 text-slate-500">
        Valid for 30 days. Not a tax invoice.
      </div>
      <dl className="m-0 mt-2.5 grid grid-cols-[90px_1fr] gap-y-px">
        {STRIPE_META.map(([label, value]) => {
          return (
            <div key={label} className="contents">
              <dt className="text-slate-500">{label}</dt>
              <dd className="m-0">{value}</dd>
            </div>
          );
        })}
      </dl>
      <div className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <b>Acme Textiles</b>
          <br />
          12 Mill Road, Leeds
        </div>
        <div>
          <b>Bill to</b>
          <br />
          Harbor Retail Inc.
          <br />
          55 Pier St, Boston
        </div>
      </div>
      <div className="mt-3 text-[13px] font-bold">
        $18,400.00 due December 25, 2026
      </div>
      <table className="mt-2.5 w-full border-collapse text-[8px]">
        <thead>
          <tr className="text-left text-slate-500">
            {["Description", "Qty", "Unit price", "Amount"].map((heading) => {
              return (
                <th
                  key={heading}
                  className={cn(
                    "border-b border-slate-200 py-1 font-medium",
                    heading === "Amount" && "text-right",
                  )}
                >
                  {heading}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {PROFORMA_LINES.map((line) => {
            return (
              <tr key={line.description}>
                <td className="border-b border-slate-100 py-[5px]">
                  {line.description}
                </td>
                <td className="border-b border-slate-100 py-[5px]">
                  {line.qty}
                </td>
                <td className="border-b border-slate-100 py-[5px]">
                  {line.price}
                </td>
                <td className="border-b border-slate-100 py-[5px] text-right">
                  {line.amount}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="ml-auto mt-2 grid w-[55%] grid-cols-[1fr_auto] gap-y-0.5">
        <span>Total</span>
        <span>$18,400.00</span>
        <b>Amount due</b>
        <b>$18,400.00</b>
      </div>
    </div>
  );
}

interface MiniStripeDocProps {
  title: string;
  number: string;
  /** Drawn lighter, for the document that came first. */
  isFaded?: boolean;
}

/** A small Stripe-style document with its title, number and total. */
function MiniStripeDoc({ title, number, isFaded }: MiniStripeDocProps) {
  return (
    <div
      className={cn(
        "min-w-0 flex-[1_1_160px] rounded border-t-4 border-amber-400 bg-white p-3.5 text-[9px]",
        isFaded
          ? "opacity-80 shadow-[0_1px_3px_rgba(0,0,0,.1)]"
          : "shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]",
      )}
    >
      <div className="text-sm font-bold">{title}</div>
      <div className="text-slate-500">{number}</div>
      <div className="mt-1.5 font-bold">$18,400.00</div>
    </div>
  );
}

const CHIP =
  "rounded-full bg-white px-4 py-2.5 text-[15px] font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]";

const CURRENCIES = ["USD $", "EUR €", "INR ₹", "AED", "GBP £"] as const;

const TAX_LABELS = ["GST 18%", "VAT 20%", "Sales Tax 8.25%"] as const;

const STRIPE_META = [
  ["Invoice number", "PI-2026-007"],
  ["Date of issue", "November 25, 2026"],
  ["Date due", "December 25, 2026"],
] as const;

const PROFORMA_LINES = [
  {
    description: "Organic cotton tote, printed",
    qty: "2,000",
    price: "$8.20",
    amount: "$16,400.00",
  },
  {
    description: "Freight to Boston",
    qty: "1",
    price: "$2,000.00",
    amount: "$2,000.00",
  },
] as const;

const COMPARISON_ROWS = [
  {
    feature: "Issued",
    first: "Before the sale",
    second: "After the sale or delivery",
  },
  { feature: "Payment demand", first: "No, an estimate", second: "Yes" },
  { feature: "Recorded as revenue", first: "No", second: "Yes" },
  {
    feature: "Tax can be claimed on it",
    first: "No",
    second: "Yes, where rules allow",
  },
  {
    feature: "Can change before final",
    first: "Yes",
    second: "Only by credit note",
  },
] as const;
