import { Check, Info } from "lucide-react";

import { cn } from "@/lib/utils";

import { CARD, MockField, MockSectionTitle, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/uk-invoice-template`: a VAT-registered sole trader in Leeds billing a
 * Manchester client for four days of design work. 4 × 450.00 = 1,800.00, plus VAT at 20%
 * (360.00), makes 2,160.00 GBP. The default template prints bare amounts with the
 * currency code after the total; only the Stripe-style one prints the £ sign.
 */
export const UK_STORY_ART = {
  steps: {
    "uk-gbp-dates": UkGbpDatesArt,
    "uk-vat": UkVatArt,
    "uk-reverse-charge": UkReverseChargeArt,
    "uk-get-paid": UkGetPaidArt,
  },
  heroScenes: {
    "uk-vat-pdf": UkHeroScene,
  },
  features: {
    "uk-hmrc-checklist": UkHmrcChecklistArt,
  },
} as const satisfies StoryArtModule;

/** GBP, a UK date format and a VAT number set in the form, beside the PDF they make. */
function UkHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="Currency" value="GBP £ Pound" isSelect />
          <MockField label="Date Format" value="DD/MM/YYYY" isSelect />
        </div>
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Seller Information" isOpen />
        <MockField label="VAT no" value="GB123456789" isFocused />
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Invoice Items" isOpen />
        <div className="grid grid-cols-3 gap-2.5">
          <MockField label="Qty" value="4" />
          <MockField label="Net price" value="450.00" />
          <MockField label="VAT" value="20" />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <div className="text-[15px] font-bold">
              Invoice No. of: 2026-031
            </div>
            <div className="ml-auto text-right text-[7.5px]">
              Date of issue: <b>20/03/2026</b>
              <br />
              Payment due: <b>19/04/2026</b>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            <UkParty
              heading="Seller"
              name="Amelia Hart Design"
              address="14 Mill Lane, Leeds LS1 4AB"
              vatNo="GB123456789"
            />
            <UkParty
              heading="Buyer"
              name="Thornbury & Co Ltd"
              address="2 King Street, Manchester M2 4LQ"
              vatNo="GB987654321"
            />
          </div>

          <table className="mt-3.5 w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="text-center font-bold">
                {HERO_TABLE_HEADINGS.map((heading) => {
                  return (
                    <th key={heading} className={PDF_CELL}>
                      {heading}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-blue-100">
                <td className={PDF_CELL}>1.</td>
                <td className={PDF_CELL}>Brand identity, design days</td>
                <td className={cn(PDF_CELL, "text-right")}>4</td>
                <td className={cn(PDF_CELL, "text-right")}>450.00</td>
                <td className={cn(PDF_CELL, "text-center")}>20%</td>
                <td className={cn(PDF_CELL, "text-right")}>360.00</td>
                <td className={cn(PDF_CELL, "text-right")}>2,160.00</td>
              </tr>
              <tr>
                <td
                  colSpan={HERO_TABLE_HEADINGS.length}
                  className={cn(PDF_CELL, "text-right")}
                >
                  SUM: <b>2,160.00</b>
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-3.5 text-[11px] font-bold underline">
            To pay: 2,160.00 GBP
          </div>
          <div className="mt-[3px]">
            Amount in words: <b>two thousand one hundred sixty GBP 00/100</b>
          </div>
        </div>
      </div>
    </div>
  );
}

interface UkPartyProps {
  /** "Seller" or "Buyer". */
  heading: string;
  name: string;
  address: string;
  /** Printed after the "VAT no" label. */
  vatNo: string;
}

/**
 * The seller or buyer block of the PDF. Unlike `MockParty` it ends on the VAT number,
 * the line a VAT invoice in the UK cannot do without.
 */
function UkParty({ heading, name, address, vatNo }: UkPartyProps) {
  return (
    <div className="min-w-0">
      <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
        {heading}
      </div>
      <div className="mt-[5px] text-[9.5px] font-bold">{name}</div>
      <div className="font-semibold">{address}</div>
      <div className="truncate">
        VAT no: <b>{vatNo}</b>
      </div>
    </div>
  );
}

/** The currency and date format pickers, and how each template prints the date. */
function UkGbpDatesArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2 sm:items-center">
      <div className={cn(CARD, "flex flex-col gap-2.5 p-[18px]")}>
        <MockField label="Currency" value="GBP £ Pound" isSelect />
        <MockField label="Date Format" value="DD/MM/YYYY" isSelect isFocused />
      </div>
      <div className="flex flex-col gap-2">
        <Sample caption="Default template" value="20/03/2026" />
        <Sample caption="Stripe-style" value="20 March 2026" />
      </div>
    </div>
  );
}

/** The two ways a UK seller sets tax: registered at 20%, or not registered at 0. */
function UkVatArt() {
  return (
    <div className="flex w-full max-w-[460px] flex-col gap-3">
      <div className={cn(CARD, "flex flex-col gap-3 p-[18px]")}>
        <span className="text-sm font-semibold text-slate-900">
          VAT-registered
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="VAT" value="20" isFocused />
          <MockField label="VAT no" value="GB123456789" />
        </div>
      </div>
      <div className={cn(CARD, "flex flex-col gap-3 p-[18px]")}>
        <span className="text-sm font-semibold text-slate-900">
          Not registered
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="VAT" value="0" />
          <MockField label="VAT no" value="Hidden on the PDF" />
        </div>
      </div>
    </div>
  );
}

/** The notes field carrying the reverse-charge line, for a seller outside the UK. */
function UkReverseChargeArt() {
  return (
    <div className={cn(CARD, "flex max-w-[460px] flex-col gap-3.5 p-5")}>
      <div className="grid grid-cols-2 gap-2.5">
        <MockField label="Currency" value="GBP £ Pound" isSelect />
        <MockField label="VAT" value="0" />
      </div>
      <MockField label="Tax number label" value="Tax ID" />
      <div className="flex flex-col gap-[5px] text-xs text-gray-900">
        Notes
        <span className="rounded-md border border-slate-900 bg-white px-2.5 py-2 text-[13px] leading-snug shadow-[0_0_0_3px_rgba(15,23,42,.12)]">
          Reverse charge: customer to account for VAT to HMRC.
        </span>
      </div>
    </div>
  );
}

/** Bank details and a due date 30 days out, as a UK client pays them. */
function UkGetPaidArt() {
  return (
    <div className={cn(CARD, "flex max-w-[460px] flex-col gap-3 p-5")}>
      <MockSectionTitle title="Seller Information" isOpen />
      <MockField
        label="Account Number"
        value="Sort code 20-00-00, account 12345678"
      />
      <MockField label="Payment method" value="Bank transfer" />
      <div className="grid grid-cols-2 gap-2.5">
        <MockField label="Date of issue" value="20/03/2026" />
        <MockField label="Payment due" value="19/04/2026" isFocused />
      </div>
    </div>
  );
}

/** What HMRC expects on an invoice, as two checklists, and the scope note under them. */
function UkHmrcChecklistArt() {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        <ChecklistColumn title="Every invoice" items={EVERY_INVOICE} />
        <ChecklistColumn
          title="VAT-registered, add"
          items={VAT_INVOICE}
          isTinted
        />
      </div>
      <p className="m-0 mt-3 flex items-start gap-2.5 rounded-[14px] border border-neutral-200 px-[18px] py-4 text-sm leading-relaxed text-neutral-700">
        <Info
          className="mt-0.5 size-4 flex-none"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          A limited company also adds its registered name, company number and
          registered office address. This is not accounting software and makes
          no tax guarantees.
        </span>
      </p>
    </div>
  );
}

interface ChecklistColumnProps {
  title: string;
  items: readonly string[];
  /** Tints the items, for the list that only applies to some sellers. */
  isTinted?: boolean;
}

/** One titled checklist. */
function ChecklistColumn({ title, items, isTinted }: ChecklistColumnProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-neutral-600">{title}</span>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((item) => {
          return (
            <li
              key={item}
              className={cn(
                "flex items-start gap-2.5 rounded-[14px] px-[18px] py-4 text-[15px] leading-normal",
                isTinted ? "bg-blue-50" : "bg-neutral-100",
              )}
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
    </div>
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

const HERO_TABLE_HEADINGS = [
  "No",
  "Name of goods/service",
  "Qty",
  "Net price",
  "VAT",
  "VAT Amount",
  "Gross amount",
] as const;

const EVERY_INVOICE = [
  "A unique invoice number",
  "Your name or business name and address",
  "The client's name and address",
  "The date of issue",
  "What you supplied, line by line, with the amount",
  "The total amount due",
] as const;

const VAT_INVOICE = [
  "Your VAT registration number",
  "The time of supply, if it differs from the issue date",
  "The net price and VAT rate of each line",
  "The VAT charged, in pounds",
] as const;
