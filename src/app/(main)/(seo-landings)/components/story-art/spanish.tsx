import {
  getDefaultInvoiceNumberLabel,
  INVOICE_PDF_TRANSLATIONS,
} from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import type { TranslationSchema } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations-schema";
import {
  formatAmount,
  formatAmountInWordsWithCurrency,
} from "@/app/(main)/(app)/utils/format-amount";
import type { SupportedCurrencies } from "@/app/schema";
import { cn } from "@/lib/utils";
import { numberToWords } from "@/utils/number-to-words";

import { ChipTour } from "./motion/chip-tour";
import {
  TimedMark,
  TimedShow,
  TimedSwap,
  TimelineScene,
} from "./motion/timeline-scene";
import { CARD, MockField, MockSectionTitle, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/spanish-invoice-generator`. Every Spanish word on the drawn PDFs is
 * read from the `es` entry of the PDF catalog, every amount from the app's formatters,
 * so the page can't drift from what the PDF prints.
 */
export const SPANISH_STORY_ART = {
  steps: {
    "spanish-glossary": SpanishGlossaryArt,
    "spanish-tax-label": SpanishTaxLabelArt,
    "spanish-words": SpanishWordsArt,
    "spanish-currency": SpanishCurrencyArt,
  },
  heroScenes: {
    "spanish-pdf": SpanishPdfHeroScene,
  },
  features: {
    "spanish-terms": SpanishTermsArt,
  },
} as const satisfies StoryArtModule;

/**
 * The form set to Spanish beside the PDF it makes. The PDF opens in English and each
 * label turns Spanish in turn, as if the language had just been picked; the seller's
 * own details stay as typed. On a phone the form drops away.
 */
function SpanishPdfHeroScene() {
  const net = formatAmount({ amount: NET, numberFormatLocale: "es" });

  const total = formatAmount({ amount: TOTAL, numberFormatLocale: "es" });

  return (
    <TimelineScene
      loopMs={HERO_LOOP_MS}
      className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
    >
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <MockField label="PDF language" value="Spanish (Español)" isFocused />
        <MockField label="Currency" value="EUR € Euro" isSelect />
        <MockField label="Tax label" value={ES.invoiceItemsTable.vat} />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="text-[15px] font-bold">
              <TimedSwap {...heroLabel("number")} />{" "}
              <span className="whitespace-nowrap">1/11-2026</span>
            </div>
            <div className="text-right text-[7.5px]">
              <TimedSwap {...heroLabel("issued")} />: <b>2026-11-25</b>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            {(["seller", "buyer"] as const).map((party) => {
              return (
                <div key={party} className="min-w-0">
                  <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
                    <TimedSwap {...heroLabel(party)} />
                  </div>
                  <div className="mt-[5px] text-[9.5px] font-bold">
                    {PARTIES[party].name}
                  </div>
                  <div className="font-semibold">{PARTIES[party].address}</div>
                </div>
              );
            })}
          </div>
          <table className="mt-3.5 w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="text-center font-bold">
                <th className={PDF_CELL}>
                  <TimedSwap {...heroLabel("item")} />
                </th>
                <th className={PDF_CELL}>
                  <TimedSwap {...heroLabel("tax")} />
                </th>
                <th className={PDF_CELL}>
                  <TimedSwap {...heroLabel("sum")} />
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={PDF_CELL}>Diseño web</td>
                <td className={cn(PDF_CELL, "text-center")}>{TAX_RATE}%</td>
                <td className={cn(PDF_CELL, "text-right")}>{total}</td>
              </tr>
            </tbody>
          </table>
          <div className="mt-3.5 text-[11px] font-bold underline">
            <TimedSwap {...heroLabel("toPay")} />: {total} EUR
          </div>
          <div className="mt-[3px]">
            <TimedSwap {...heroLabel("words")} />:{" "}
            <b lang="es">{amountInWords({ amount: TOTAL, currency: "EUR" })}</b>
          </div>
          <div className="mt-[3px] text-neutral-500">
            {ES.vatSummaryTable.net({ customTaxLabel: TAX_LABEL })}: {net}
          </div>
        </div>
      </div>
    </TimelineScene>
  );
}

/** The labels a Spanish PDF prints, flipping between English and Spanish on a loop. */
function SpanishGlossaryArt() {
  return (
    <TimelineScene
      loopMs={GLOSSARY_LOOP_MS}
      isDecorative
      className="grid w-full max-w-[520px] grid-cols-2 gap-3 sm:grid-cols-3"
    >
      {GLOSSARY.map((pick, index) => {
        return (
          <div
            key={index}
            className={cn(
              CARD,
              "flex h-[72px] items-center px-4 text-[15px] font-semibold",
            )}
          >
            <TimedSwap
              atMs={GLOSSARY_SWAP_MS + index * GLOSSARY_STAGGER_MS}
              from={pick(EN)}
              to={pick(ES)}
            />
          </div>
        );
      })}
    </TimelineScene>
  );
}

/** The tax label and tax number label renamed: IVA, IGIC, or IVA with a Mexican RFC. */
function SpanishTaxLabelArt() {
  return (
    <ChipTour
      label="Tax setup"
      options={TAX_SETUPS.map((setup) => {
        const tax = (NET * setup.rate) / 100;

        return {
          label: setup.chip,
          panel: (
            <div
              lang="es"
              className="rounded bg-white p-5 text-[11px] leading-normal text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
            >
              <div>
                {setup.idLabel}: <b>{setup.idPlaceholder}</b>
              </div>
              <table className="mt-3 w-full border-collapse text-[10px]">
                <thead>
                  <tr className="text-center font-bold">
                    <th className={PDF_CELL}>
                      {ES.vatSummaryTable.vatRate({
                        customTaxLabel: setup.label,
                      })}
                    </th>
                    <th className={PDF_CELL}>
                      {ES.vatSummaryTable.net({ customTaxLabel: setup.label })}
                    </th>
                    <th className={PDF_CELL}>{setup.label}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cn(PDF_CELL, "text-center")}>
                      {setup.rate}%
                    </td>
                    <td className={cn(PDF_CELL, "text-right")}>
                      {formatAmount({ amount: NET, numberFormatLocale: "es" })}
                    </td>
                    <td className={cn(PDF_CELL, "text-right")}>
                      {formatAmount({ amount: tax, numberFormatLocale: "es" })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ),
        };
      })}
    />
  );
}

/**
 * 1234 written out in Spanish, a word at a time, then the two things Spanish counting
 * gets right marked: mil on its own, never un mil, and the y between tens and units.
 */
function SpanishWordsArt() {
  const words = (numberToWords({ value: WORDS_VALUE, language: "es" }) ?? "")
    .split(" ")
    .filter(Boolean);

  const marked = words.length * WORD_GAP_MS + MARK_DELAY_MS;

  return (
    <TimelineScene
      loopMs={WORDS_LOOP_MS}
      isDecorative
      className="flex w-full max-w-[520px] flex-col items-start gap-4"
    >
      <span className="text-5xl font-extrabold tabular-nums tracking-tight">
        {WORDS_VALUE}
      </span>
      <span lang="es" className="flex flex-wrap gap-x-2 text-2xl font-semibold">
        {words.map((word, index) => {
          const mark = isMarkedWord(word) ? WORD_MARKS[word] : null;

          return (
            <TimedShow key={index} atMs={index * WORD_GAP_MS}>
              {mark ? (
                <TimedMark atMs={marked} markClassName={mark.className}>
                  {word}
                </TimedMark>
              ) : (
                word
              )}
            </TimedShow>
          );
        })}
      </span>
      <span className="flex flex-wrap gap-4 text-sm text-stone-600">
        {Object.values(WORD_MARKS).map((mark) => {
          return (
            <TimedShow key={mark.note} atMs={marked}>
              <span className={cn("border-b-2", mark.borderClassName)}>
                {mark.note}
              </span>
            </TimedShow>
          );
        })}
      </span>
    </TimelineScene>
  );
}

/** The same Spanish total in euros, pesos and dollars: Spanish punctuation throughout. */
function SpanishCurrencyArt() {
  const total = formatAmount({ amount: TOTAL, numberFormatLocale: "es" });

  return (
    <ChipTour
      label="Currency"
      options={CURRENCIES.map((currency) => {
        return {
          label: currency,
          panel: (
            <div
              lang="es"
              className="rounded bg-white p-6 text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
            >
              <div className="text-lg font-bold underline">
                {ES.paymentTotals.toPay}: {total} {currency}
              </div>
              <div className="mt-1 text-xs">
                {ES.paymentTotals.amountInWords}:{" "}
                <b>{amountInWords({ amount: TOTAL, currency })}</b>
              </div>
            </div>
          ),
        };
      })}
    />
  );
}

/**
 * The labels a Spanish PDF prints, beside their English, as plain content: a list
 * screen readers read, unlike the drawings.
 */
function SpanishTermsArt() {
  return (
    <dl className="m-0 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {TERMS.map((term) => {
        return (
          <div
            key={term.english}
            className="rounded-[14px] bg-stone-100 px-5 py-4"
          >
            <dt lang="es" className="text-base font-semibold">
              {term.spanish(ES)}
            </dt>
            <dd className="m-0 mt-0.5 text-[15px] text-neutral-600">
              {term.english}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Whether the words step marks this word. */
function isMarkedWord(word: string): word is keyof typeof WORD_MARKS {
  return Object.hasOwn(WORD_MARKS, word);
}

/** A hero label's English and Spanish, and when it turns, from the label's place in the order. */
function heroLabel(key: HeroLabelKey) {
  return {
    from: HERO_LABELS[key]("en"),
    to: HERO_LABELS[key]("es"),
    atMs: HERO_SWAP_START_MS + HERO_LABEL_ORDER.indexOf(key) * HERO_SWAP_GAP_MS,
  };
}

interface AmountInWordsArgs {
  amount: number;
  currency: SupportedCurrencies;
}

/** The default template's amount-in-words line in Spanish, e.g. "… EUR 56/100". */
function amountInWords({ amount, currency }: AmountInWordsArgs) {
  const cents = Math.round(amount * 100);

  return formatAmountInWordsWithCurrency({
    amountInWords:
      numberToWords({ value: Math.floor(cents / 100), language: "es" }) ?? "",
    currency,
    fractionalPart: String(cents % 100).padStart(2, "0"),
  });
}

/** Typed wide: the catalog narrows each entry's label functions. */
const ES: TranslationSchema = INVOICE_PDF_TRANSLATIONS.es;

const EN: TranslationSchema = INVOICE_PDF_TRANSLATIONS.en;

/** The hero's labels, each read from the catalog of the language asked for. */
const HERO_LABELS = {
  number: (language: HeroLanguage) => {
    return getDefaultInvoiceNumberLabel(language, "default");
  },
  issued: (language: HeroLanguage) => {
    return CATALOGS[language].dateOfIssue;
  },
  seller: (language: HeroLanguage) => {
    return CATALOGS[language].seller.name;
  },
  buyer: (language: HeroLanguage) => {
    return CATALOGS[language].buyer.name;
  },
  item: (language: HeroLanguage) => {
    return CATALOGS[language].invoiceItemsTable.nameOfGoodsService;
  },
  tax: (language: HeroLanguage) => {
    return CATALOGS[language].invoiceItemsTable.vat;
  },
  sum: (language: HeroLanguage) => {
    return CATALOGS[language].invoiceItemsTable.sum;
  },
  toPay: (language: HeroLanguage) => {
    return CATALOGS[language].paymentTotals.toPay;
  },
  words: (language: HeroLanguage) => {
    return CATALOGS[language].paymentTotals.amountInWords;
  },
} as const;

/** The two languages the hero moves between. */
type HeroLanguage = "en" | "es";

const CATALOGS: Record<HeroLanguage, TranslationSchema> = { en: EN, es: ES };

type HeroLabelKey = keyof typeof HERO_LABELS;

/** The order the hero's labels turn Spanish in, top of the page down. */
const HERO_LABEL_ORDER: readonly HeroLabelKey[] = [
  "number",
  "issued",
  "seller",
  "buyer",
  "item",
  "tax",
  "sum",
  "toPay",
  "words",
];

const HERO_LOOP_MS = 9000;

const HERO_SWAP_START_MS = 700;

const HERO_SWAP_GAP_MS = 260;

const PARTIES = {
  seller: { name: "Lucía Romero Diseño", address: "Calle Mayor 12, Madrid" },
  buyer: { name: "Cliente Ejemplo S.L.", address: "Gran Vía 45, Madrid" },
} as const;

/** 1.020,30 net at Spain's 21% IVA comes to 1.234,56. */
const NET = 1020.3;

const TAX_RATE = 21;

const TAX_LABEL = "IVA";

const TOTAL = Math.round(NET * (1 + TAX_RATE / 100) * 100) / 100;

const GLOSSARY = [
  (t: TranslationSchema) => {
    return t.stripe.invoice;
  },
  (t: TranslationSchema) => {
    return t.seller.name;
  },
  (t: TranslationSchema) => {
    return t.buyer.name;
  },
  (t: TranslationSchema) => {
    return t.stripe.dateDue;
  },
  (t: TranslationSchema) => {
    return t.paymentTotals.toPay;
  },
  (t: TranslationSchema) => {
    return t.paymentInfo.paymentMethod;
  },
] as const;

const GLOSSARY_LOOP_MS = 5600;

/** Halfway: the cards rest in English, then in Spanish. */
const GLOSSARY_SWAP_MS = 2400;

const GLOSSARY_STAGGER_MS = 70;

/** What the tax step tours: Spain's IVA, the Canaries' IGIC, and Mexico's IVA with an RFC. */
const TAX_SETUPS = [
  {
    chip: "IVA",
    label: "IVA",
    rate: 21,
    idLabel: "NIF/CIF",
    idPlaceholder: "B00000000",
  },
  {
    chip: "IGIC",
    label: "IGIC",
    rate: 7,
    idLabel: "NIF/CIF",
    idPlaceholder: "B00000000",
  },
  {
    chip: "IVA · RFC (México)",
    label: "IVA",
    rate: 16,
    idLabel: "RFC",
    // the SAT's own generic RFC, the one for the public at large
    idPlaceholder: "XAXX010101000",
  },
] as const;

const WORDS_VALUE = 1234;

const WORDS_LOOP_MS = 7000;

const WORD_GAP_MS = 320;

const MARK_DELAY_MS = 400;

/** The words the words step marks, and what each mark says. */
const WORD_MARKS = {
  mil: {
    note: "mil, never un mil",
    className: "bg-orange-200",
    borderClassName: "border-orange-300",
  },
  y: {
    note: "y joins tens and units",
    className: "bg-sky-200",
    borderClassName: "border-sky-300",
  },
} as const;

const CURRENCIES = ["EUR", "MXN", "USD"] as const;

/** The feature's glossary: each Spanish label from the catalog, with its English. */
const TERMS = [
  {
    spanish: (t: TranslationSchema) => {
      return `${t.invoiceNumber}`;
    },
    english: "Invoice number",
  },
  {
    spanish: (t: TranslationSchema) => {
      return `${t.seller.name} / ${t.buyer.name}`;
    },
    english: "Seller / Buyer",
  },
  {
    spanish: (t: TranslationSchema) => {
      return t.dateOfIssue;
    },
    english: "Date of issue",
  },
  {
    spanish: (t: TranslationSchema) => {
      return t.stripe.dateDue;
    },
    english: "Due date",
  },
  {
    spanish: (t: TranslationSchema) => {
      return `${t.invoiceItemsTable.vat} · ${t.seller.vatNo}`;
    },
    english: "VAT · Tax ID",
  },
  {
    spanish: (t: TranslationSchema) => {
      return `${t.invoiceItemsTable.netPrice({ customTaxLabel: "" })} / ${t.invoiceItemsTable.preTaxAmount({ customTaxLabel: "" })}`;
    },
    english: "Net price / Gross amount",
  },
  {
    spanish: (t: TranslationSchema) => {
      return t.paymentTotals.toPay;
    },
    english: "Total to pay",
  },
  {
    spanish: (t: TranslationSchema) => {
      return t.paymentTotals.amountInWords;
    },
    english: "Amount in words",
  },
  {
    spanish: (t: TranslationSchema) => {
      return t.paymentInfo.paymentMethod;
    },
    english: "Payment method",
  },
] as const;
