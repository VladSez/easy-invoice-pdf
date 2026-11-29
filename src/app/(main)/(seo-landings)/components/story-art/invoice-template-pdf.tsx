import { CircleAlert, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

import { BLANK_INVOICE_PDF_HREFS } from "../../invoice-template-pdf/blank-invoice-pdf-hrefs";
import { StoryComparisonTable } from "./comparison-table";
import { EnglishInvoicePdf } from "./english-invoice-pdf";
import { CARD, MockField, MockSectionTitle, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/invoice-template-pdf`: the form against a Word file, the totals, the
 * parts of an invoice PDF, and the blank PDF to print. The amounts are a 20% VAT invoice
 * the app would compute: 1,800.00 + 250.00 net, 410.00 VAT, 2,460.00 to pay.
 */
export const INVOICE_TEMPLATE_PDF_STORY_ART = {
  steps: {
    "template-pdf-form": TemplatePdfFormArt,
    "template-pdf-totals": TemplatePdfTotalsArt,
    "template-pdf-format": TemplatePdfFormatArt,
    "template-pdf-blank": TemplatePdfBlankArt,
  },
  heroScenes: {
    "template-pdf-app": TemplatePdfHeroScene,
  },
  features: {
    "template-pdf-comparison": TemplatePdfComparisonArt,
  },
} as const satisfies StoryArtModule;

/** The line items being typed beside the PDF they make. */
function TemplatePdfHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="Invoice Items" isOpen />
        <MockField
          label="Name of goods/service"
          value="Brand identity design"
        />
        <div className="grid grid-cols-3 gap-2.5">
          <MockField label="Qty" value="1" />
          <MockField label="Net price" value="1,800.00" isFocused />
          <MockField label="VAT" value="20" />
        </div>
        <TotalRow label="Total, calculated" value="2,460.00 GBP" />
        <div className="my-0.5 h-px bg-gray-200" />
        <MockField label="Name of goods/service" value="Business card layout" />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <EnglishInvoicePdf
          number="1/11-2026"
          issued="2026-11-25"
          secondDate={{ label: "Payment due", value: "2026-12-09" }}
          seller={{
            name: "Northside Studio Ltd",
            address: "14 Mill Lane, Leeds LS1 4AB",
            email: "hello@northside.studio",
          }}
          buyer={{
            name: "Harbour Coffee Co",
            address: "2 Quay Street, Bristol BS1 4DB",
            email: "accounts@harbour.coffee",
          }}
          lines={HERO_LINES}
          sum="2,460.00"
          toPay="2,460.00 GBP"
          inWords="two thousand four hundred sixty GBP 00/100"
        />
      </div>
    </div>
  );
}

/** A Word file whose hand-typed total went stale, beside the form that adds a row. */
function TemplatePdfFormArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center">
      <div className="rounded-xl bg-white p-4 text-xs text-neutral-600 opacity-85 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
        <div className="flex items-center justify-between font-semibold text-neutral-900">
          invoice-template.docx
          <CircleAlert className="size-3.5 text-rose-600" strokeWidth={2.4} />
        </div>
        <div className="mt-2.5 rounded-md border border-dashed border-neutral-300 p-2 font-mono text-[11px] leading-relaxed">
          Design ....... 1,800.00
          <br />
          Cards .......... 250.00
          <br />
          <span className="line-through">Total ........ 1,800.00</span>
        </div>
        <div className="mt-2 text-[11px]">Total typed by hand, now wrong</div>
      </div>

      <div className={cn(CARD, "flex flex-col gap-2.5 p-4")}>
        <span className="text-sm font-semibold text-slate-900">
          Invoice Items
        </span>
        {HERO_LINES.map((line) => {
          return (
            <div
              key={line.name}
              className="flex justify-between gap-3 rounded-md border border-gray-200 px-2.5 py-[7px] text-xs"
            >
              <span className="truncate">{line.name}</span>
              <span>{line.price}</span>
            </div>
          );
        })}
        <span className="inline-flex items-center gap-1 self-start rounded-md border border-dashed border-slate-400 px-2.5 py-1.5 text-xs font-medium text-slate-900">
          <Plus className="size-3" strokeWidth={2.4} />
          Add invoice item
        </span>
      </div>
    </div>
  );
}

/** The VAT summary and the total in words, as the PDF prints them. */
function TemplatePdfTotalsArt() {
  return (
    <div className="w-full max-w-[460px] rounded bg-white p-5 text-[10px] leading-normal text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
      <table className="w-full border-collapse text-[9.5px]">
        <thead>
          <tr className="text-center font-bold">
            {["VAT rate", "Net", "VAT", "Pre-tax amount"].map((heading) => {
              return (
                <th key={heading} className={PDF_CELL}>
                  {heading}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          <tr className="bg-rose-100">
            <td className={cn(PDF_CELL, "text-center")}>20%</td>
            <td className={cn(PDF_CELL, "text-right")}>2,050.00</td>
            <td className={cn(PDF_CELL, "text-right")}>410.00</td>
            <td className={cn(PDF_CELL, "text-right")}>2,460.00</td>
          </tr>
          <tr>
            <td className={cn(PDF_CELL, "font-bold")}>Total</td>
            <td className={cn(PDF_CELL, "text-right")}>2,050.00</td>
            <td className={cn(PDF_CELL, "text-right")}>410.00</td>
            <td className={cn(PDF_CELL, "text-right")}>2,460.00</td>
          </tr>
        </tbody>
      </table>
      <div className="mt-3 text-[13px] font-bold underline">
        To pay: 2,460.00 GBP
      </div>
      <div className="mt-0.5">
        Amount in words: <b>two thousand four hundred sixty GBP 00/100</b>
      </div>
    </div>
  );
}

/** Every part of an invoice PDF, as chips: the step's list, drawn. */
function TemplatePdfFormatArt() {
  return (
    <ul className="m-0 flex w-full max-w-[520px] list-none flex-wrap content-center justify-center gap-2.5 p-0">
      {INVOICE_PARTS.map((part) => {
        return (
          <li
            key={part}
            className="rounded-full bg-white px-3.5 py-2 text-sm shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
          >
            {part}
          </li>
        );
      })}
    </ul>
  );
}

/** The two blank PDFs, ruled for a pen, each with its download link. */
function TemplatePdfBlankArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2">
      {BLANK_PAPERS.map((paper) => {
        return (
          <div
            key={paper.size}
            className="flex flex-col gap-[9px] rounded bg-white p-[18px] shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
          >
            <div className="flex justify-between text-[13px] font-bold">
              INVOICE
              <span className="text-[11px] font-medium text-neutral-500">
                {paper.size}
              </span>
            </div>
            {RULED_LINES.map((line) => {
              return <span key={line} className="h-px bg-neutral-300" />;
            })}
            <a
              href={paper.href}
              download
              className="mt-1.5 self-start rounded-lg bg-neutral-900 px-3 py-2 text-[13px] font-medium text-white no-underline hover:bg-neutral-700"
            >
              Download {paper.size}
            </a>
          </div>
        );
      })}
    </div>
  );
}

/** The form set against a Word or Google Docs template. */
function TemplatePdfComparisonArt() {
  return (
    <StoryComparisonTable
      variant="versus"
      columns={[
        { title: "This template", subtitle: "Filled in and laid out for you" },
        { title: "Word or Google Docs", subtitle: "A file you edit by hand" },
      ]}
      rows={COMPARISON_ROWS}
      cta={{
        href: "/",
        label: "Create an invoice",
        slug: "invoice-template-pdf",
      }}
    />
  );
}

interface TotalRowProps {
  label: string;
  value: string;
}

/** The form's calculated total, tinted with the page's rose. */
function TotalRow({ label, value }: TotalRowProps) {
  return (
    <div className="flex justify-between rounded-md bg-rose-50 px-2.5 py-2 text-xs text-slate-600 shadow-[inset_0_0_0_1px_rgba(244,63,94,.35)]">
      <span>{label}</span>
      <b className="text-slate-900">{value}</b>
    </div>
  );
}

const HERO_LINES = [
  {
    name: "Brand identity design",
    qty: "1",
    price: "1,800.00",
    amount: "2,160.00",
  },
  {
    name: "Business card layout",
    qty: "1",
    price: "250.00",
    amount: "300.00",
  },
];

const INVOICE_PARTS = [
  "Seller and buyer details",
  "Tax numbers",
  "Invoice number",
  "Issue, service and due dates",
  "Line items with qty and price",
  "Tax summary",
  "To pay, paid, left to pay",
  "Bank details",
  "Notes",
  "Your logo",
] as const;

const BLANK_PAPERS = [
  { size: "A4", href: BLANK_INVOICE_PDF_HREFS.a4 },
  { size: "US Letter", href: BLANK_INVOICE_PDF_HREFS.letter },
] as const;

const RULED_LINES = [1, 2, 3, 4, 5] as const;

const COMPARISON_ROWS = [
  {
    feature: "Totals",
    first: "Calculate themselves",
    better: "first",
    second: "Typed by hand",
  },
  {
    feature: "An extra line item",
    first: "Adds a row",
    better: "first",
    second: "Often breaks the layout",
  },
  {
    feature: "On another computer",
    first: "Looks the same",
    better: "first",
    second: "Fonts substitute",
  },
  {
    feature: "Tax label and currency",
    first: "Set once",
    better: "first",
    second: "Retyped everywhere",
  },
  {
    feature: "Output",
    first: "A PDF, always",
    better: "first",
    second: "An export step",
  },
] as const;
