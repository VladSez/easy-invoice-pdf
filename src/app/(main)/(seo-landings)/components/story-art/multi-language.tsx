import { Check } from "lucide-react";

import {
  getDefaultInvoiceNumberLabel,
  INVOICE_PDF_TRANSLATIONS,
} from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import type { TranslationSchema } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations-schema";
import {
  formatAmount,
  formatAmountInWordsWithCurrency,
} from "@/app/(main)/(app)/utils/format-amount";
import { formatDateWithLocale } from "@/app/(main)/(app)/utils/format-date-with-locale";
import {
  DEFAULT_DATE_FORMAT,
  LANGUAGE_TO_LABEL,
  LANGUAGE_TO_LABEL_WITH_REGION,
  LANGUAGE_TO_LONG_DATE_FORMAT,
  LANGUAGE_TO_NATIVE_LABEL,
  SUPPORTED_INVOICE_PDF_LANGUAGES,
  type SupportedLanguages,
} from "@/app/schema";
import { cn } from "@/lib/utils";
import { numberToWords } from "@/utils/number-to-words";

import {
  CARD,
  MockField,
  MockParty,
  MockSectionTitle,
  PDF_CELL,
} from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/multi-language-invoice-generator`.
 *
 * Every translated word they show is read from the PDF's own catalog and formatters
 * rather than typed here, so the page can't drift from what the PDF prints: a label
 * reworded in `pdf-translations.ts`, or a language added to the schema, shows up here too.
 */
export const MULTI_LANGUAGE_STORY_ART = {
  steps: {
    "multi-language-every-label": EveryLabelArt,
    "multi-language-amount-in-words": AmountInWordsArt,
    "multi-language-dates-and-tax": DatesAndTaxArt,
    "multi-language-currency-separate": CurrencySeparateArt,
  },
  heroScenes: {
    "multi-language-dropdown": LanguageDropdownHeroScene,
  },
  features: {
    "multi-language-grid": LanguageGridArt,
  },
} as const satisfies StoryArtModule;

/**
 * The PDF language picker with Spanish just picked, beside the Spanish PDF it makes. On a
 * phone the form drops away and the PDF is left on its own, as in the default scene.
 */
function LanguageDropdownHeroScene() {
  // typed wide: the catalog's own type narrows each entry's label functions, and Spanish
  // writes some of them without the tax-label argument the schema passes to every one
  const t: TranslationSchema = INVOICE_PDF_TRANSLATIONS.es;

  const taxLabel = t.invoiceItemsTable.vat;

  const gross = HERO_NET_PRICE * (1 + HERO_TAX_RATE / 100);

  const net = formatEur({ amount: HERO_NET_PRICE, language: "es" });

  const total = formatEur({ amount: gross, language: "es" });

  return (
    <div className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <div className="flex flex-col gap-[5px] text-xs text-gray-900">
          PDF language
          <span className="flex justify-between rounded-md border border-sky-600 bg-white px-2.5 py-[7px] text-[13px] shadow-[0_0_0_3px_rgb(186_230_253)]">
            {LANGUAGE_TO_LABEL_WITH_REGION.es}
          </span>
        </div>
        <ul className="m-0 flex list-none flex-col rounded-lg border border-gray-200 p-1 text-[13px] text-gray-900 shadow-[0_12px_24px_-12px_rgba(0,0,0,.2)]">
          {HERO_PICKER_LANGUAGES.map((language) => {
            const isPicked = language === "es";

            return (
              <li
                key={language}
                className={cn(
                  "flex items-center justify-between rounded-[5px] px-2 py-1.5",
                  isPicked ? "bg-sky-100" : null,
                )}
              >
                {LANGUAGE_TO_LABEL_WITH_REGION[language]}
                {isPicked ? (
                  <Check className="size-3.5 text-sky-600" strokeWidth={2.6} />
                ) : null}
              </li>
            );
          })}
        </ul>
        <MockField label="Currency" value="EUR € Euro" />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div
          lang="es"
          className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="text-[15px] font-bold">
              {getDefaultInvoiceNumberLabel("es", "default")}{" "}
              <span className="whitespace-nowrap">{DRAWN_INVOICE_NUMBER}</span>
            </div>
            <div className="text-right text-[7.5px]">
              {t.dateOfIssue}:{" "}
              <b className="whitespace-nowrap">{DRAWN_ISSUE_DATE_ISO}</b>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            <MockParty
              heading={t.seller.name}
              name="Alex Morgan Design"
              address="Calle Mayor 12, Madrid"
              email="hello@example.com"
              emailLabel={t.seller.email}
            />
            <MockParty
              heading={t.buyer.name}
              name="Cliente Ejemplo S.L."
              address="Gran Vía 45, Madrid"
              email="cuentas@example.com"
              emailLabel={t.buyer.email}
            />
          </div>
          <table className="mt-3.5 w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="text-center font-bold">
                {[
                  t.invoiceItemsTable.no,
                  t.invoiceItemsTable.nameOfGoodsService,
                  t.invoiceItemsTable.amount,
                  t.invoiceItemsTable.netPrice({ customTaxLabel: taxLabel }),
                  taxLabel,
                  t.invoiceItemsTable.preTaxAmount({
                    customTaxLabel: taxLabel,
                  }),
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
                <td className={PDF_CELL}>Diseño web</td>
                <td className={cn(PDF_CELL, "text-right")}>1</td>
                <td className={cn(PDF_CELL, "text-right")}>{net}</td>
                <td className={cn(PDF_CELL, "text-center")}>
                  {HERO_TAX_RATE}%
                </td>
                <td className={cn(PDF_CELL, "text-right")}>{total}</td>
              </tr>
              <tr>
                <td colSpan={6} className={cn(PDF_CELL, "text-right")}>
                  {t.invoiceItemsTable.sum}: <b>{total}</b>
                </td>
              </tr>
            </tbody>
          </table>
          <div className="mt-3.5 text-[11px] font-bold underline">
            {t.paymentTotals.toPay}: {total} EUR
          </div>
          <div className="mt-[3px]">
            {t.paymentTotals.amountInWords}:{" "}
            <b>{amountInWordsLine({ amount: gross, language: "es" })}</b>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The same corner of one invoice in English and in German, with every label the language
 * rewrote highlighted. The seller's own details stay as typed.
 */
function EveryLabelArt() {
  return (
    <div className="flex w-full flex-wrap items-start gap-4" aria-hidden="true">
      <LabelledPdfCorner language="en" />
      <LabelledPdfCorner language="de" isHighlighted />
    </div>
  );
}

interface LabelledPdfCornerProps {
  language: SupportedLanguages;
  /** Paints the translated labels, for the language being switched to. */
  isHighlighted?: boolean;
}

function LabelledPdfCorner({
  language,
  isHighlighted,
}: LabelledPdfCornerProps) {
  const t = INVOICE_PDF_TRANSLATIONS[language];

  const mark = isHighlighted ? "bg-sky-200" : undefined;

  const total = formatEur({ amount: STEP_TOTAL, language });

  return (
    <div
      lang={language}
      className="min-w-0 flex-[1_1_220px] rounded bg-white p-[18px] text-[9px] leading-normal text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
    >
      <div
        lang="en"
        className={cn(
          "mb-2 text-[10px]",
          isHighlighted ? "text-sky-700" : "text-neutral-500",
        )}
      >
        {LANGUAGE_TO_LABEL[language]}
      </div>
      <div className="text-xs font-bold">
        <span className={mark}>{t.invoiceNumber}</span>: {DRAWN_INVOICE_NUMBER}
      </div>
      <div>
        <span className={mark}>{t.dateOfIssue}</span>:{" "}
        <b>{DRAWN_ISSUE_DATE_ISO}</b>
      </div>
      <div className="mt-2 border-b border-gray-500 font-bold">
        <span className={mark}>{t.seller.name}</span>
      </div>
      <div>
        <span className={mark}>{t.seller.vatNo}</span>: <b>GB123456789</b>
      </div>
      <div className="mt-2 font-bold underline">
        <span className={mark}>{t.paymentTotals.toPay}</span>: {total} EUR
      </div>
      <div className="[overflow-wrap:anywhere]">
        <span className={mark}>{t.paymentTotals.amountInWords}</span>:{" "}
        <b>{amountInWordsLine({ amount: STEP_TOTAL, language })}</b>
      </div>
    </div>
  );
}

/** One amount spelled out in four languages, each by its own grammar. */
function AmountInWordsArt() {
  return (
    <div
      className={cn(CARD, "max-w-[500px] px-[22px] py-1.5 text-sm")}
      aria-hidden="true"
    >
      <div className="flex justify-between gap-3 border-b border-neutral-200/70 py-3">
        <span className="text-neutral-600">Amount</span>
        <span className="font-bold tabular-nums">{WORDS_AMOUNT}</span>
      </div>
      {AMOUNT_IN_WORDS_EXAMPLES.map(({ language, note }) => {
        return (
          <div
            key={language}
            className="border-b border-neutral-200/70 py-3 last:border-b-0"
          >
            <div className="text-xs text-neutral-500">
              {LANGUAGE_TO_LABEL[language]} · {note}
            </div>
            <div
              lang={language}
              className="font-semibold [overflow-wrap:anywhere]"
            >
              {spellOut({ amount: WORDS_AMOUNT, language })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * The same day and the tax column's heading in four languages, then the row a user makes
 * their own. The dates are each language's long form, which the Stripe-style template
 * starts with.
 */
function DatesAndTaxArt() {
  return (
    <div
      className={cn(CARD, "max-w-[520px] px-5 py-2 text-sm")}
      aria-hidden="true"
    >
      <table className="w-full border-collapse">
        <thead>
          <tr className="text-left text-xs text-neutral-500">
            <th className="py-2.5 font-medium">Language</th>
            <th className="py-2.5 font-medium">Date</th>
            <th className="py-2.5 font-medium">Tax</th>
          </tr>
        </thead>
        <tbody>
          {DATE_AND_TAX_LANGUAGES.map((language) => {
            return (
              <tr key={language} className="border-t border-neutral-200/70">
                <td className="py-[11px] pr-3 text-neutral-600">
                  {LANGUAGE_TO_LABEL[language]}
                </td>
                <td lang={language} className="py-[11px] pr-3 font-semibold">
                  {formatDateWithLocale({
                    date: DRAWN_DATE,
                    selectedDateFormat: LANGUAGE_TO_LONG_DATE_FORMAT[language],
                    language,
                  })}
                </td>
                <td lang={language} className="py-[11px] font-semibold">
                  {INVOICE_PDF_TRANSLATIONS[language].invoiceItemsTable.vat}
                </td>
              </tr>
            );
          })}
          <tr className="border-t border-neutral-200/70">
            <td className="py-[11px] pr-3 text-neutral-600">Your own</td>
            <td className="py-[11px] pr-3 font-semibold">
              {formatDateWithLocale({
                date: DRAWN_DATE,
                selectedDateFormat: DEFAULT_DATE_FORMAT,
                language: "en",
              })}
            </td>
            <td className="py-[11px]">
              <span className="rounded-[5px] border border-dashed border-sky-600 px-1.5 py-px font-semibold">
                GST
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** A Swedish invoice billed in euros: two settings, and the total they make together. */
function CurrencySeparateArt() {
  const t = INVOICE_PDF_TRANSLATIONS.sv;

  return (
    <div
      className={cn(CARD, "flex max-w-[440px] flex-col gap-3.5 p-5")}
      aria-hidden="true"
    >
      <div className="grid grid-cols-2 gap-2.5">
        <MockField
          label="PDF language"
          value={LANGUAGE_TO_LABEL_WITH_REGION.sv}
          isSelect
        />
        <MockField label="Currency" value="EUR € Euro" isSelect />
      </div>
      <div
        lang="sv"
        className="rounded-lg bg-slate-50 px-4 py-3.5 text-[13px] text-neutral-900 shadow-[inset_0_0_0_1px_#e5e7eb]"
      >
        <div className="font-bold underline">
          {t.paymentTotals.toPay}:{" "}
          {formatEur({ amount: STEP_TOTAL, language: "sv" })} EUR
        </div>
        <div className="mt-1 text-[11px] text-slate-600">
          {t.invoiceItemsTable.vat} {SWEDISH_TAX_RATE}% · {t.invoiceNumber}{" "}
          {DRAWN_INVOICE_NUMBER}
        </div>
      </div>
    </div>
  );
}

/**
 * Every language the PDF can be written in, with the title the Stripe-style template
 * prints in it. Real content rather than a picture, so it is a list screen readers can
 * read, and it is read off the schema, so a new language gets its card without an edit
 * here.
 */
function LanguageGridArt() {
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 md:grid-cols-4">
      {SUPPORTED_INVOICE_PDF_LANGUAGES.map((language) => {
        const t = INVOICE_PDF_TRANSLATIONS[language];

        const isNewest = language === NEWEST_LANGUAGE;

        return (
          <li
            key={language}
            className={cn(
              "min-w-0 rounded-[14px] border px-4 py-3.5",
              isNewest ? "border-sky-600 bg-sky-50" : "border-neutral-200/70",
            )}
          >
            <div className="flex justify-between gap-1.5 text-xs text-neutral-500">
              <span lang={language}>{LANGUAGE_TO_NATIVE_LABEL[language]}</span>
              {isNewest ? (
                <span className="font-semibold text-sky-700">Newest</span>
              ) : null}
            </div>
            <div
              lang={language}
              className="mt-1 text-xl font-bold tracking-[-0.02em]"
            >
              {t.stripe.invoice}
            </div>
            {isNewest ? (
              <div className="mt-1 text-xs text-neutral-700">
                Prints {t.seller.vatNo} and {t.invoiceItemsTable.vat}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

interface FormatEurArgs {
  amount: number;
  /** The invoice language, whose number format the amount follows. */
  language: SupportedLanguages;
}

/** An amount as the default template prints it in `language`, before its "EUR". */
function formatEur({ amount, language }: FormatEurArgs) {
  return formatAmount({ amount, numberFormatLocale: language });
}

/** A whole amount in words, from the same converter the PDF uses. */
function spellOut({ amount, language }: FormatEurArgs) {
  return numberToWords({ value: Math.floor(amount), language }) ?? "";
}

/** The default template's amount-in-words line, e.g. "… EUR 00/100". */
function amountInWordsLine({ amount, language }: FormatEurArgs) {
  return formatAmountInWordsWithCurrency({
    amountInWords: spellOut({ amount, language }),
    currency: "EUR",
    fractionalPart: "00",
  });
}

/** The invoice number every drawing prints, the app's default for November 2026. */
const DRAWN_INVOICE_NUMBER = "1/11-2026";

/** The issue date the drawn PDFs print, in the default template's ISO format. */
const DRAWN_ISSUE_DATE_ISO = "2026-11-25";

/** The day the dates step writes in each language. */
const DRAWN_DATE = "2025-12-17";

const HERO_NET_PRICE = 2400;

/** Spain's standard IVA rate. */
const HERO_TAX_RATE = 21;

/** The total the label and currency steps print. */
const STEP_TOTAL = 2880;

/** Sweden's standard moms rate. */
const SWEDISH_TAX_RATE = 25;

/** The amount the amount-in-words step spells out. */
const WORDS_AMOUNT = 1234;

/** The few languages the hero's open picker shows, Spanish among them. */
const HERO_PICKER_LANGUAGES = [
  "en",
  "de",
  "es",
  "fr",
  "sv",
] as const satisfies readonly SupportedLanguages[];

/** The languages whose grammar the amount-in-words step shows off, and what to notice. */
const AMOUNT_IN_WORDS_EXAMPLES = [
  { language: "sv", note: "one compound word" },
  { language: "nb", note: "spaced, with og" },
  { language: "de", note: "run together" },
  { language: "pl", note: "its own forms of each number" },
] as const satisfies readonly {
  language: SupportedLanguages;
  note: string;
}[];

const DATE_AND_TAX_LANGUAGES = [
  "de",
  "es",
  "sv",
  "uk",
] as const satisfies readonly SupportedLanguages[];

/** The most recently added PDF language, badged in the grid. */
const NEWEST_LANGUAGE = "pt-BR" satisfies SupportedLanguages;
