import { cn } from "@/lib/utils";

import { CARD, MockField, MockSectionTitle, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/export-invoice-format`: a USD invoice from India, exported under a
 * Letter of Undertaking. Every label is the app's own (Header Notes, the tax number's
 * Label and Number, SWIFT/BIC, the QR code card), and every number and identifier is a
 * sample or an obvious placeholder.
 */
export const EXPORT_INVOICE_STORY_ART = {
  steps: {
    "export-currency": ExportCurrencyArt,
    "export-lut": ExportLutArt,
    "export-gstin-sac": ExportGstinSacArt,
    "export-get-paid": ExportGetPaidArt,
  },
  heroScenes: {
    "export-usd-invoice": ExportUsdInvoiceHeroScene,
  },
  features: {
    "export-limits": ExportLimitsArt,
  },
} as const satisfies StoryArtModule;

/**
 * The form with the export settings filled in, beside the USD invoice they make. On a
 * phone the form drops away and the PDF is left on its own.
 */
function ExportUsdInvoiceHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <MockField label="Currency" value={USD_LABEL} isSelect />
        <MockTextarea
          label="Header Notes"
          lines={[LUT_DECLARATION, LUT_REFERENCE]}
        />

        <div className="my-0.5 h-px bg-gray-200" />

        <MockSectionTitle title="Seller Information" isOpen />
        <MockSubheading title="Tax number" />
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2.5">
          <MockField label="Label" value="GSTIN" />
          <MockField label="Number" value={GSTIN_PLACEHOLDER} />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
          {/* wraps the date under the number on a phone, rather than the number itself */}
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[15px] font-bold">
                Invoice No. of: {INVOICE_NUMBER}
              </div>
              <div className="mt-0.5 max-w-[250px] bg-orange-50 text-[7.5px] font-bold">
                {LUT_DECLARATION}
                <br />
                {LUT_REFERENCE}
              </div>
            </div>
            <div className="flex-none text-right text-[7.5px]">
              Date of issue: <b>{ISSUE_DATE}</b>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            <PdfSellerBlock withBankDetails />
            <div className="min-w-0">
              <PdfPartyHeading heading="Buyer" />
              <div className="mt-[5px] text-[9.5px] font-bold">
                Client Company Inc.
              </div>
              <div className="font-semibold">Austin, Texas, United States</div>
              <div className="truncate">
                e-mail: <b>accounts@example.com</b>
              </div>
            </div>
          </div>

          <table className="mt-3.5 w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="text-center font-bold">
                {[
                  "No",
                  "Name of goods/service",
                  "Qty",
                  "Net price",
                  "IGST",
                  "IGST Amount",
                  "Pre-tax amount",
                ].map((heading) => {
                  return (
                    <th key={heading} className={PDF_CELL}>
                      {heading}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={PDF_CELL}>1.</td>
                <td className={PDF_CELL}>{SERVICE_NAME}</td>
                <td className={cn(PDF_CELL, "text-right")}>1</td>
                <td className={cn(PDF_CELL, "text-right")}>{AMOUNT}</td>
                <td className={cn(PDF_CELL, "text-center")}>0%</td>
                <td className={cn(PDF_CELL, "text-right")}>0.00</td>
                <td className={cn(PDF_CELL, "text-right")}>{AMOUNT}</td>
              </tr>
              <tr>
                <td colSpan={7} className={cn(PDF_CELL, "text-right")}>
                  SUM: <b>{AMOUNT}</b>
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-3.5 text-[11px] font-bold underline">
            To pay: {AMOUNT} USD
          </div>
          <div className="mt-[3px]">
            Amount in words: <b>{AMOUNT_IN_WORDS}</b>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The currency picker open on USD, and the totals it prints. */
function ExportCurrencyArt() {
  return (
    <div
      className="flex w-full flex-wrap items-center gap-4"
      aria-hidden="true"
    >
      <div
        className={cn(
          CARD,
          "flex min-w-0 flex-[1_1_220px] flex-col gap-1.5 p-[18px]",
        )}
      >
        <MockField label="Currency" value={USD_LABEL} isSelect isFocused />
        <div className="overflow-hidden rounded-lg border border-gray-200 text-[13px] text-slate-900">
          {CURRENCY_OPTIONS.map((option, index) => {
            return (
              <div
                key={option}
                className={cn(
                  "truncate px-2.5 py-[7px]",
                  index === 0 ? "bg-slate-100 font-semibold" : null,
                )}
              >
                {option}
              </div>
            );
          })}
        </div>
      </div>

      <div className="min-w-0 flex-[1_1_200px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <div className="inline-block bg-orange-50 text-xs font-bold underline">
          To pay: {AMOUNT} USD
        </div>
        <div className="mt-1">
          Left to pay: <b>{AMOUNT} USD</b>
        </div>
        <div className="mt-1">
          Amount in words: <b>{AMOUNT_IN_WORDS}</b>
        </div>
      </div>
    </div>
  );
}

/** The LUT declaration typed into Header Notes, and where it prints. */
function ExportLutArt() {
  return (
    <div
      className="flex w-full max-w-[520px] flex-col gap-4"
      aria-hidden="true"
    >
      <div className={cn(CARD, "p-[18px]")}>
        <MockTextarea
          label="Header Notes"
          lines={[LUT_DECLARATION, LUT_REFERENCE]}
          isFocused
        />
      </div>

      <div className="rounded bg-white px-[18px] py-4 text-[9px] leading-normal text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <b className="text-xs">Invoice No. of: {INVOICE_NUMBER}</b>
          <span>
            Date of issue: <b>{ISSUE_DATE}</b>
          </span>
        </div>
        <div className="mt-1 max-w-[300px] bg-orange-50 font-bold">
          {LUT_DECLARATION}
          <br />
          {LUT_REFERENCE}
        </div>
      </div>
    </div>
  );
}

/** The tax number and tax labels renamed, with the SAC code in the item's name. */
function ExportGstinSacArt() {
  return (
    <div
      className="flex w-full flex-wrap items-center gap-4"
      aria-hidden="true"
    >
      <div
        className={cn(
          CARD,
          "flex min-w-0 flex-[1_1_220px] flex-col gap-2.5 p-[18px]",
        )}
      >
        <MockSubheading title="Tax number" />
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
          <MockField label="Label" value="GSTIN" isFocused />
          <MockField label="Number" value={GSTIN_PLACEHOLDER} />
        </div>
        <div className="my-0.5 h-px bg-gray-200" />
        <MockField label="Name" value={SERVICE_NAME} />
        <MockSubheading title="Tax settings" />
        <div className="grid grid-cols-2 gap-2">
          <MockField label="Label" value="IGST" />
          <MockField label="Rate" value="0" />
        </div>
      </div>

      <div className="min-w-0 flex-[1.2_1_240px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <PdfSellerBlock withBankDetails={false} />
        <table className="mt-2.5 w-full border-collapse text-[8px]">
          <thead>
            <tr className="text-center font-bold">
              {["Name", "Net price", "IGST"].map((heading) => {
                return (
                  <th key={heading} className={PDF_CELL}>
                    {heading}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={PDF_CELL}>{SERVICE_NAME}</td>
              <td className={cn(PDF_CELL, "text-right")}>{AMOUNT}</td>
              <td className={cn(PDF_CELL, "text-center")}>0%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The seller's bank details for a wire, and a QR code for a payment link. */
function ExportGetPaidArt() {
  return (
    <div
      className="flex w-full flex-wrap items-center gap-4"
      aria-hidden="true"
    >
      <div
        className={cn(
          CARD,
          "flex min-w-0 flex-[1.3_1_240px] flex-col gap-2.5 p-[18px]",
        )}
      >
        <MockSubheading title="Contact & payment" />
        <MockField label="Account Number" value="[YOUR ACCOUNT NUMBER]" />
        <MockField label="SWIFT/BIC" value="[YOUR SWIFT/BIC]" />
        <div className="my-0.5 h-px bg-gray-200" />
        <span className="text-sm font-semibold text-slate-900">QR code</span>
        <MockField
          label="Link or text to encode"
          value="https://paypal.me/your-name"
          isFocused
        />
      </div>

      <div className="flex min-w-0 flex-[0_1_170px] flex-col items-center gap-2 rounded-xl bg-white p-4 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <QrCodeDrawing />
        <span className="text-[11px] text-neutral-600">Scan to pay</span>
      </div>
    </div>
  );
}

/**
 * What the generator leaves to GST software and the CA. Real content rather than a
 * picture, so it is a list screen readers can read.
 */
function ExportLimitsArt() {
  return (
    <div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {EXPORT_LIMITS.map((limit) => {
          return (
            <li
              key={limit.title}
              className="rounded-2xl border border-neutral-200/80 p-[18px]"
            >
              <div className="text-base font-semibold">{limit.title}</div>
              <p className="mt-1.5 text-pretty text-sm leading-relaxed text-neutral-600">
                {limit.description}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-neutral-600">
        Confirm the details for your business with your CA.
      </p>
    </div>
  );
}

interface PdfSellerBlockProps {
  /** Prints the account number and SWIFT/BIC under the tax number, as the PDF does. */
  withBankDetails: boolean;
}

/** The seller block of the drawn PDF, with the tax number renamed to GSTIN. */
function PdfSellerBlock({ withBankDetails }: PdfSellerBlockProps) {
  return (
    <div className="min-w-0">
      <PdfPartyHeading heading="Seller" />
      <div className="mt-[5px] text-[9.5px] font-bold">
        Priya Sharma Software
      </div>
      <div className="font-semibold">Pune, Maharashtra, India</div>
      {/* wraps rather than cuts off, so the placeholder reads whole on a 375px phone */}
      <div className="break-words">
        GSTIN: <b>{GSTIN_PLACEHOLDER}</b>
      </div>
      {withBankDetails ? (
        <>
          <div className="break-words">
            Account Number: <b>[YOUR ACCOUNT]</b>
          </div>
          <div className="break-words">
            SWIFT/BIC number: <b>[YOUR SWIFT]</b>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** The ruled title over the drawn PDF's seller or buyer block. */
function PdfPartyHeading({ heading }: { heading: string }) {
  return (
    <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
      {heading}
    </div>
  );
}

/** The small caps title of a group of fields inside a form section. */
function MockSubheading({ title }: { title: string }) {
  return (
    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
      {title}
    </div>
  );
}

interface MockTextareaProps {
  label: string;
  /** The text in the box, one entry per line. */
  lines: readonly string[];
  /** Draws the focus ring, for the field being typed in. */
  isFocused?: boolean;
}

/** A labelled multi-line field, drawn like `MockField` but wrapping instead of cut off. */
function MockTextarea({ label, lines, isFocused }: MockTextareaProps) {
  return (
    <div className="flex min-w-0 flex-col gap-[5px] text-xs text-gray-900">
      {label}
      <span
        className={cn(
          "flex min-w-0 flex-col rounded-md border bg-white px-2.5 py-[7px] text-[13px] leading-normal",
          isFocused
            ? "border-slate-900 shadow-[0_0_0_3px_rgba(15,23,42,.12)]"
            : "border-gray-300",
        )}
      >
        {lines.map((line) => {
          return <span key={line}>{line}</span>;
        })}
      </span>
    </div>
  );
}

/** A QR code, drawn: the three finder squares and a scatter of modules, not a real code. */
function QrCodeDrawing() {
  return (
    <svg
      width="104"
      height="104"
      viewBox="0 0 21 21"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="21" height="21" fill="#fff" />
      <path fill="#111" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z" />
      <path fill="#fff" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" />
      <path
        fill="#111"
        d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2zM8 1h1v2H8zM10 0h2v1h-2zM9 4h3v1H9zM8 8h2v2H8zM11 8h3v1h-3zM12 10h2v2h-2zM8 12h3v1H8zM15 8h2v2h-2zM18 9h3v1h-3zM14 14h2v2h-2zM17 15h3v1h-3zM15 18h3v2h-3zM10 15h2v3h-2zM8 18h2v3H8zM19 18h2v3h-2zM0 9h2v2H0zM3 8h3v1H3zM4 11h3v1H4z"
      />
    </svg>
  );
}

/** How the currency picker names a currency: code, symbol, full name. */
const USD_LABEL = "USD $ United States Dollar";

const CURRENCY_OPTIONS = [
  USD_LABEL,
  "EUR € Euro",
  "GBP £ British Pound Sterling",
  "INR ₹ Indian Rupee",
] as const;

/** The same number the hero toast names its PDF after. */
const INVOICE_NUMBER = "1/11-2026";

const ISSUE_DATE = "29/11/2026";

/** The sample total. The default template prints it with the currency code, no symbol. */
const AMOUNT = "1,234.56";

/** What the app writes out for 1,234.56 USD in English. */
const AMOUNT_IN_WORDS = "one thousand two hundred and thirty-four USD 56/100";

const LUT_DECLARATION =
  "Supply meant for export under Letter of Undertaking without payment of integrated tax";

const LUT_REFERENCE = "LUT ref: [YOUR LUT NUMBER]";

/** The shape of a GSTIN (15 characters), with nothing a reader could mistake for a real one. */
const GSTIN_PLACEHOLDER = "00XXXXX0000X0X0";

const SERVICE_NAME = "Software development services (SAC 998314)";

const EXPORT_LIMITS = [
  {
    title: "No lakh and crore",
    description: "Rupee amounts use 1,234,567 grouping.",
  },
  {
    title: "Amount in words counts in millions",
    description: "Thousands and millions, not lakh and crore.",
  },
  {
    title: "No CGST and SGST split",
    description:
      "One tax line only, so intrastate invoices belong in GST software.",
  },
  {
    title: "No e-invoice IRN or filing",
    description: "It makes a PDF. Nothing goes to the GST portal.",
  },
] as const;
