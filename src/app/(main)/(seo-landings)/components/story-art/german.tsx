import { Check, Info } from "lucide-react";

import { cn } from "@/lib/utils";

import { CARD, MockField, MockSectionTitle, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/german-invoice-generator`. Every German word on them is what the PDF
 * prints, taken from the `de` entry of `pdf-translations.ts`, and every amount is one
 * the app would compute.
 */
export const GERMAN_STORY_ART = {
  steps: {
    "german-glossary": GermanGlossaryArt,
    "german-tax-and-dates": GermanTaxAndDatesArt,
    "german-kleinunternehmer": GermanKleinunternehmerArt,
    "german-english-toggle": GermanEnglishToggleArt,
  },
  heroScenes: {
    "german-pdf": GermanPdfHeroScene,
  },
  features: {
    "german-invoice-checklist": GermanInvoiceChecklistArt,
  },
} as const satisfies StoryArtModule;

/**
 * The form set to German beside the default-template PDF it makes. On a phone the form
 * drops away and the PDF is left on its own, as in the app.
 */
function GermanPdfHeroScene() {
  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <MockField label="PDF language" value="German" isSelect />
        <MockField label="Currency" value="EUR € Euro" />
        <div className="grid grid-cols-2 gap-2.5">
          <MockField label="Invoice number" value="1/11-2026" />
          <MockField label="Date Format" value="DD.MM.YYYY" isSelect />
        </div>
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Seller Information" isOpen />
        <MockField label="Name" value="Lena Fischer Design" />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div
          lang="de"
          className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]"
        >
          {/* the German date labels are long, so on a phone the dates wrap under the number */}
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <div className="text-[15px] font-bold">
              Rechnungsnummer: 1/11-2026
            </div>
            <div className="ml-auto text-right text-[7.5px]">
              Ausstellungsdatum: <b>25.11.2026</b>
              <br />
              Verkaufsdatum/Leistungsdatum: <b>30.11.2026</b>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            <GermanParty
              heading="Verkäufer"
              name="Lena Fischer Design"
              address="Torstraße 12, 10119 Berlin"
              vatNo="DE123456789"
            />
            <GermanParty
              heading="Käufer"
              name="Kunde GmbH"
              address="Marktplatz 4, 80331 München"
              vatNo="DE987654321"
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
              <tr>
                <td className={PDF_CELL}>1.</td>
                <td className={PDF_CELL}>Webdesign</td>
                <td className={cn(PDF_CELL, "text-right")}>1</td>
                <td className={cn(PDF_CELL, "text-right")}>1.000,00</td>
                <td className={cn(PDF_CELL, "text-center")}>19%</td>
                <td className={cn(PDF_CELL, "text-right")}>190,00</td>
                <td className={cn(PDF_CELL, "text-right")}>1.190,00</td>
              </tr>
              <tr>
                <td colSpan={7} className={cn(PDF_CELL, "text-right")}>
                  SUMME: <b>1.190,00</b>
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-3.5 text-[11px] font-bold underline">
            Zu zahlen: 1.190,00 EUR
          </div>
          <div className="mt-[3px]">
            Betrag in Worten: <b>eintausendeinhundertneunzig EUR 00/100</b>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GermanPartyProps {
  /** "Verkäufer" or "Käufer". */
  heading: string;
  name: string;
  address: string;
  /** Printed after the USt-IdNr label. */
  vatNo: string;
}

/**
 * The seller or buyer block of the German PDF. Unlike `MockParty` it ends on the VAT ID,
 * the line a German invoice cannot do without.
 */
function GermanParty({ heading, name, address, vatNo }: GermanPartyProps) {
  return (
    <div className="min-w-0">
      <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
        {heading}
      </div>
      <div className="mt-[5px] text-[9.5px] font-bold">{name}</div>
      <div className="font-semibold">{address}</div>
      <div className="truncate">
        USt-IdNr: <b>{vatNo}</b>
      </div>
    </div>
  );
}

/**
 * What the PDF prints in German, beside the English. Real content rather than a
 * picture, so it is a table screen readers can read.
 */
function GermanGlossaryArt() {
  return (
    // the card is a wrapper, since a table with collapsed borders ignores `border-radius`
    <div className={cn(CARD, "max-w-[440px] overflow-hidden")}>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
            <th scope="col" className="px-5 pb-2 pt-4 font-semibold">
              On the PDF
            </th>
            <th scope="col" className="px-5 pb-2 pt-4 font-semibold">
              In English
            </th>
          </tr>
        </thead>
        <tbody>
          {GLOSSARY.map((entry) => {
            return (
              <tr
                key={entry.german}
                className="border-t border-neutral-200/70 first:border-t-0"
              >
                <td lang="de" className="px-5 py-2.5 font-semibold">
                  {entry.german}
                </td>
                <td className="px-5 py-2.5 text-neutral-600">
                  {entry.english}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The date format picker, what each template prints, and the tax summary in German. */
function GermanTaxAndDatesArt() {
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
        <MockField label="Date Format" value="DD.MM.YYYY" isSelect isFocused />
        <div className="flex justify-between gap-2 text-xs text-slate-600">
          Default template
          <b className="text-slate-900">17.12.2025</b>
        </div>
        <div className="flex justify-between gap-2 text-xs text-slate-600">
          Stripe-style
          <b lang="de" className="text-slate-900">
            17. Dezember 2025
          </b>
        </div>
      </div>

      <div
        lang="de"
        className="min-w-0 flex-[1.3_1_260px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
      >
        <table className="w-full border-collapse text-[8px]">
          <thead>
            <tr className="text-center font-bold">
              {["MwSt.-Satz", "Netto", "MwSt.", "Brutto"].map((heading) => {
                return (
                  <th key={heading} className={PDF_CELL}>
                    {heading}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr className="bg-yellow-100">
              <td className={cn(PDF_CELL, "text-center")}>19%</td>
              <td className={cn(PDF_CELL, "text-right")}>1.234,56</td>
              <td className={cn(PDF_CELL, "text-right")}>234,57</td>
              <td className={cn(PDF_CELL, "text-right")}>1.469,13</td>
            </tr>
            <tr>
              <td className={cn(PDF_CELL, "text-center font-bold")}>Gesamt</td>
              <td className={cn(PDF_CELL, "text-right")}>1.234,56</td>
              <td className={cn(PDF_CELL, "text-right")}>234,57</td>
              <td className={cn(PDF_CELL, "text-right")}>1.469,13</td>
            </tr>
          </tbody>
        </table>
        <div className="mt-3 text-xs font-bold underline">
          Zu zahlen: 1.469,13 EUR
        </div>
        <div className="mt-0.5">
          Restbetrag: <b>1.469,13 EUR</b>
        </div>
      </div>
    </div>
  );
}

/**
 * The tax rate's "In PDF" switch turned off, and the § 19 UStG note in the notes field,
 * which is how a Kleinunternehmer invoice is written in the app.
 */
function GermanKleinunternehmerArt() {
  return (
    <div
      className={cn(CARD, "flex max-w-[420px] flex-col gap-3.5 p-5")}
      aria-hidden="true"
    >
      <span className="text-[15px] font-semibold text-slate-900">
        Invoice Items
      </span>
      <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
        Tax settings
      </span>
      <div className="flex flex-col gap-[5px] text-xs text-gray-900">
        <div className="flex items-center justify-between gap-2">
          Rate
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="flex h-4 w-7 items-center rounded-full bg-slate-200 p-0.5">
              <span className="size-3 rounded-full bg-white shadow-sm" />
            </span>
            In PDF
          </span>
        </div>
        <span className="rounded-md border border-gray-300 bg-white px-2.5 py-[7px] text-[13px] text-slate-400">
          0
        </span>
      </div>
      <div className="h-px bg-gray-200" />
      <div className="flex flex-col gap-[5px] text-xs text-gray-900">
        <div className="flex items-center justify-between gap-2">
          Notes
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="flex h-4 w-7 items-center justify-end rounded-full bg-slate-900 p-0.5">
              <span className="size-3 rounded-full bg-white" />
            </span>
            In PDF
          </span>
        </div>
        <span
          lang="de"
          className="rounded-md border border-slate-900 bg-white px-2.5 py-[7px] text-[13px] shadow-[0_0_0_3px_rgba(15,23,42,.12)]"
        >
          Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.
        </span>
      </div>
    </div>
  );
}

/** One invoice in German and in English, under the language switch that turns one into the other. */
function GermanEnglishToggleArt() {
  return (
    <div
      className="flex w-full max-w-[480px] flex-col items-center gap-4"
      aria-hidden="true"
    >
      <div className="inline-flex rounded-full bg-white p-1 text-sm shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
        <span className="rounded-full bg-slate-900 px-4 py-1.5 font-semibold text-white">
          Deutsch
        </span>
        <span className="px-4 py-1.5 text-slate-700">English</span>
      </div>
      <div className="grid w-full grid-cols-2 gap-3">
        <MiniPdf
          lang="de"
          number="Rechnungsnummer:"
          date="Ausstellungsdatum:"
          seller="Verkäufer"
          total="Zu zahlen: 1.190,00 EUR"
        />
        <MiniPdf
          lang="en"
          number="Invoice No. of:"
          date="Date of issue:"
          seller="Seller"
          total="To pay: 1,190.00 EUR"
          isFaded
        />
      </div>
    </div>
  );
}

interface MiniPdfProps {
  lang: string;
  /** The invoice number's label; the number itself is the same on both. */
  number: string;
  /** The issue date's label; the date itself is the same on both. */
  date: string;
  /** The seller block's heading. */
  seller: string;
  /** The "to pay" line, label and amount. */
  total: string;
  /** Draws the copy that is not selected a little lighter. */
  isFaded?: boolean;
}

/** The top of a PDF, small, to compare one language with another. */
function MiniPdf({ lang, number, date, seller, total, isFaded }: MiniPdfProps) {
  return (
    <div
      lang={lang}
      className={cn(
        "min-w-0 rounded bg-white p-3.5 text-[9px] leading-[1.5] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]",
        isFaded ? "opacity-60" : null,
      )}
    >
      <div className="text-[11px] font-bold leading-tight">
        {number} <span className="whitespace-nowrap">1/11-2026</span>
      </div>
      <div className="mt-1.5">
        {date} <b className="whitespace-nowrap">2026-11-25</b>
      </div>
      <div className="mt-2 border-b border-gray-500 pb-px font-bold">
        {seller}
      </div>
      <div className="mt-2.5 text-[10px] font-bold underline">{total}</div>
    </div>
  );
}

/**
 * What German VAT law asks an invoice to show, and what this PDF is not. Real content, so
 * a list screen readers can read.
 */
function GermanInvoiceChecklistArt() {
  return (
    <div className="flex flex-col gap-4">
      <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
        {INVOICE_MUST_SHOW.map((item) => {
          return (
            <li
              key={item}
              className="flex items-start gap-3 rounded-xl bg-[#f5f5f4] px-4 py-3.5 text-[15px] leading-snug"
            >
              <Check
                className="mt-0.5 size-4 flex-none"
                strokeWidth={2.4}
                aria-hidden="true"
              />
              {item}
            </li>
          );
        })}
      </ul>
      <p className="m-0 flex items-start gap-3 rounded-xl px-4 py-3.5 text-[15px] leading-snug text-neutral-700 shadow-[inset_0_0_0_1px_#e5e5e5]">
        <Info
          className="mt-0.5 size-4 flex-none text-neutral-600"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          <b className="text-neutral-900">Not an e-invoice.</b> German B2B
          invoicing is moving to structured formats such as XRechnung and
          ZUGFeRD in stages, and a PDF from this tool is not one. Check the
          result with your Steuerberater.
        </span>
      </p>
    </div>
  );
}

/** A soft hyphen, built from its code point since the formatter unescapes `\u00ad`. */
const SHY = String.fromCodePoint(0x00_ad);

/**
 * The item table's headings, with soft hyphens where the PDF's own `withBreaks` puts its
 * break points, so on a phone they wrap the way the PDF's narrow columns do.
 */
const HERO_TABLE_HEADINGS = [
  "Nr",
  `Bezeich${SHY}nung der Ware/Dienst${SHY}leis${SHY}tung`,
  `Men${SHY}ge`,
  `Netto${SHY}preis`,
  "MwSt.",
  `MwSt.-Be${SHY}trag`,
  `Brutto${SHY}betrag`,
] as const;

const GLOSSARY = [
  { german: "Rechnung", english: "Invoice" },
  { german: "Verkäufer · Käufer", english: "Seller · Buyer" },
  { german: "Ausstellungsdatum", english: "Date of issue" },
  { german: "Fälligkeitsdatum", english: "Due date" },
  { german: "MwSt. · USt-IdNr", english: "VAT · VAT ID" },
  { german: "Zu zahlen", english: "To pay" },
  { german: "Betrag in Worten", english: "Amount in words" },
] as const;

const INVOICE_MUST_SHOW = [
  "Your full name and address, and your client's",
  "Your Steuernummer or USt-IdNr",
  "The date of issue and a unique, sequential invoice number",
  "What you supplied, and how much of it",
  "The date or period of the service",
  "Net amount, tax rate and tax amount, or why no tax is charged",
] as const;
