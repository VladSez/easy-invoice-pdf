import { formatAmountInWordsWithCurrency } from "@/app/(main)/(app)/utils/format-amount";
import { numberToWords } from "@/utils/number-to-words";

import { BLANK_INVOICE_PDF_HREFS } from "../../invoice-template-pdf/blank-invoice-pdf-hrefs";
import { StoryComparisonTable } from "./comparison-table";
import {
  HandwrittenLines,
  TemplateFormatScene,
  TemplateFormScene,
  TemplateHeroScene,
  TemplateTotalsScene,
} from "./motion/template-scenes";
import { RULED_LINES_CLASS } from "./shared";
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

/**
 * The line items typed beside the PDF they make, acted out (see `TemplateHeroScene`):
 * the first price is typed, a second item is added, and every total follows.
 */
function TemplatePdfHeroScene() {
  return (
    <TemplateHeroScene
      pdf={{
        number: "1/11-2026",
        issued: "2026-11-25",
        secondDate: { label: "Payment due", value: "2026-12-09" },
        seller: {
          name: "Northside Studio Ltd",
          address: "14 Mill Lane, Leeds LS1 4AB",
          email: "hello@northside.studio",
        },
        buyer: {
          name: "Harbour Coffee Co",
          address: "2 Quay Street, Bristol BS1 4DB",
          email: "accounts@harbour.coffee",
        },
      }}
      items={[
        { name: HERO_LINES[0].name, priceDigits: "1800" },
        { name: HERO_LINES[1].name, priceDigits: "250" },
      ]}
      taxRate={TAX_RATE}
      currency={CURRENCY}
      wordsByCents={heroWordsByCents()}
    />
  );
}

/** A Word file whose hand-typed total goes stale as rows are added to the form beside it. */
function TemplatePdfFormArt() {
  return (
    <TemplateFormScene
      items={[
        {
          name: "Brand identity design",
          docName: "Design .......",
          price: 1800,
        },
        { name: "Business card layout", docName: "Cards ........", price: 250 },
        { name: "Social media kit", docName: "Social .......", price: 400 },
      ]}
      docTotal="1,800.00"
    />
  );
}

/** The VAT summary and the total in words, re-totalled as the rate or tax name changes. */
function TemplatePdfTotalsArt() {
  return (
    <TemplateTotalsScene
      net={NET_TOTAL}
      currency={CURRENCY}
      rates={TOTALS_RATES}
      labels={TAX_LABELS}
      wordsByRate={Object.fromEntries(
        TOTALS_RATES.map((rate) => {
          return [rate, amountInWords(NET_TOTAL * (1 + rate / 100))];
        }),
      )}
    />
  );
}

/** Every part of an invoice PDF, as switches beside a small PDF that shows where each prints. */
function TemplatePdfFormatArt() {
  return <TemplateFormatScene parts={INVOICE_PARTS} />;
}

/** The two blank PDFs, ruled for a pen, each with its download link; the A4 one gets filled in. */
function TemplatePdfBlankArt() {
  return (
    <div className="grid w-full max-w-[520px] gap-4 sm:grid-cols-2">
      {BLANK_PAPERS.map((paper) => {
        return (
          <div
            key={paper.size}
            // lifts a little under the pointer, inviting the download
            className="flex flex-col gap-[9px] rounded bg-white p-[18px] shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)] transition-[transform,box-shadow] duration-200 ease-out-strong hover:-translate-y-1 hover:shadow-[0_32px_56px_-24px_rgba(0,0,0,.35),0_1px_3px_rgba(0,0,0,.1)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex justify-between text-[13px] font-bold">
              INVOICE
              <span className="text-[11px] font-medium text-neutral-500">
                {paper.size}
              </span>
            </div>
            {paper.handwriting ? (
              <HandwrittenLines lines={paper.handwriting} />
            ) : (
              <div aria-hidden="true" className={RULED_LINES_CLASS}>
                {RULED_LINES.map((line) => {
                  return <span key={line} className="h-px bg-neutral-300" />;
                })}
              </div>
            )}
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

/**
 * The amount in words for every total the hero passes through: each digit of the first
 * price typed alone, then each digit of the second on top of the whole first. Worked
 * out here with the PDF's own formatter, so the scene ships no number-to-words code.
 */
function heroWordsByCents() {
  const firstPrices = prefixes("1800");

  const totals = [
    ...firstPrices.map((price) => {
      return price;
    }),
    ...prefixes("250").map((price) => {
      return 1800 + price;
    }),
  ].map((net) => {
    return net * (1 + TAX_RATE / 100);
  });

  return Object.fromEntries(
    totals.map((total) => {
      return [Math.round(total * 100), amountInWords(total)];
    }),
  );
}

/** A number as each of its typed prefixes: "250" is 0, 2, 25, 250. */
function prefixes(digits: string) {
  return Array.from({ length: digits.length + 1 }, (_, length) => {
    return Number(digits.slice(0, length)) || 0;
  });
}

/** The default template's amount-in-words line in English, e.g. "… GBP 00/100". */
function amountInWords(amount: number) {
  const cents = Math.round(amount * 100);

  const whole = Math.floor(cents / 100);

  return formatAmountInWordsWithCurrency({
    amountInWords: numberToWords({ value: whole, language: "en" }) ?? "",
    currency: CURRENCY,
    fractionalPart: String(cents % 100).padStart(2, "0"),
  });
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

/** The parts of an invoice PDF, each with the region of the drawn PDF it fills. */
const INVOICE_PARTS = [
  { key: "parties", label: "Seller and buyer details" },
  { key: "taxNumbers", label: "Tax numbers" },
  { key: "number", label: "Invoice number" },
  { key: "dates", label: "Issue, service and due dates" },
  { key: "lines", label: "Line items with qty and price" },
  { key: "taxSummary", label: "Tax summary" },
  { key: "toPay", label: "To pay, paid, left to pay" },
  { key: "bank", label: "Bank details" },
  { key: "notes", label: "Notes" },
  { key: "logo", label: "Your logo" },
] as const;

const TAX_RATE = 20;

const CURRENCY = "GBP";

/** The two items' net prices together. */
const NET_TOTAL = 2050;

/** The rates the totals step offers, the page's own 20% last. */
const TOTALS_RATES = [0, 5, 20] as const;

/** What the tax can be called, as the step's copy names them. */
const TAX_LABELS = ["VAT", "GST", "Sales Tax"] as const;

const BLANK_PAPERS = [
  {
    size: "A4",
    href: BLANK_INVOICE_PDF_HREFS.a4,
    // what a pen writes on its ruled lines, one entry per line
    handwriting: [
      "Harbour Coffee Co",
      "Brand identity design   1,800.00",
      "Business card layout   250.00",
      "VAT 20%   410.00",
      "To pay   2,460.00 GBP",
    ],
  },
  {
    size: "US Letter",
    href: BLANK_INVOICE_PDF_HREFS.letter,
    handwriting: null,
  },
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
