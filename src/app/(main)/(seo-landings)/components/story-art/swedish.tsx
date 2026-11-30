import { INVOICE_PDF_TRANSLATIONS } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import type { TranslationSchema } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations-schema";
import { formatCurrency } from "@/app/(main)/(app)/utils/format-currency";
import { formatDateWithLocale } from "@/app/(main)/(app)/utils/format-date-with-locale";
import {
  CURRENCY_SYMBOLS,
  CURRENCY_TO_LABEL,
  LANGUAGE_TO_LONG_DATE_FORMAT,
  type SupportedCurrencies,
} from "@/app/schema";
import { cn } from "@/lib/utils";

import { ChipTour } from "./motion/chip-tour";
import {
  TimedGap,
  TimedShow,
  TimedSwap,
  TimelineScene,
} from "./motion/timeline-scene";
import { CARD, MockField, MockSectionTitle } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/swedish-invoice-generator`. Every Swedish word on the drawn PDFs is
 * read from the `sv` entry of the PDF catalog, and every amount and date from the app's
 * own formatters, so the page can't drift from what the PDF prints.
 */
export const SWEDISH_STORY_ART = {
  steps: {
    "swedish-labels": SwedishLabelsArt,
    "swedish-krona-format": SwedishKronaFormatArt,
    "swedish-compound-words": SwedishCompoundWordsArt,
    "swedish-dates": SwedishDatesArt,
  },
  heroScenes: {
    "swedish-sek-pdf": SwedishSekHeroScene,
  },
  features: {
    "swedish-terms": SwedishTermsArt,
  },
} as const satisfies StoryArtModule;

/**
 * The form beside the Stripe-style PDF in Swedish. The currency switches from US dollars
 * to kronor and the amount re-formats in place, from 1 234,56 US$ to 1 234,56 kr. On a
 * phone the form drops away.
 */
function SwedishSekHeroScene() {
  const amount = (currency: SupportedCurrencies) => {
    return {
      from: formatCurrency({
        amount: AMOUNT,
        currency: "USD",
        numberFormatLocale: "sv",
      }),
      to: formatCurrency({
        amount: AMOUNT,
        currency,
        numberFormatLocale: "sv",
      }),
      atMs: CURRENCY_SWITCH_MS,
      isLitOnChange: true,
    };
  };

  const issued = longDate(ISSUED);

  const due = longDate(DUE);

  return (
    <TimelineScene
      loopMs={HERO_LOOP_MS}
      className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
    >
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <MockField label="PDF language" value="Swedish (Svenska)" isSelect />
        <MockField
          label="Currency"
          isSelect
          value={
            <TimedSwap
              atMs={CURRENCY_SWITCH_MS}
              from={currencyLabel("USD")}
              to={currencyLabel("SEK")}
            />
          }
        />
        <MockField label="Template" value="Stripe-style" isSelect />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div
          lang="sv"
          className="bg-white px-6 pb-7 pt-6 text-[9.5px] leading-normal text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]"
        >
          <div className="text-xl font-bold tracking-tight">
            {SV.stripe.invoice}
          </div>
          <dl className="m-0 mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-neutral-600">
            <dt>{SV.stripe.invoiceNumber}</dt>
            <dd className="m-0 font-semibold text-neutral-900">1/11-2026</dd>
            <dt>{SV.stripe.dateOfIssue}</dt>
            <dd className="m-0 font-semibold text-neutral-900">{issued}</dd>
            <dt>{SV.stripe.dateDue}</dt>
            <dd className="m-0 font-semibold text-neutral-900">{due}</dd>
          </dl>
          <div className="mt-3.5 grid grid-cols-2 gap-[18px]">
            <div>
              <b>Lindqvist Design AB</b>
              <br />
              {SV.seller.vatNo}: {VAT_NUMBER_PLACEHOLDER}
            </div>
            <div>
              <b>{SV.stripe.billTo}</b>
              <br />
              Kund Exempel AB
              <br />
              Drottninggatan 5, Stockholm
            </div>
          </div>
          <div className="mt-4 text-base font-bold">
            <TimedSwap {...amount("SEK")} /> {SV.stripe.due} {due}
          </div>
          <div className="mt-3.5 grid grid-cols-[1fr_44px_88px] border-b border-neutral-200 py-1.5 text-neutral-500">
            <span>{SV.stripe.description}</span>
            <span>{SV.stripe.qty}</span>
            <span className="text-right">{SV.stripe.amount}</span>
          </div>
          <div className="grid grid-cols-[1fr_44px_88px] py-1.5">
            <span>Webbdesign</span>
            <span>1</span>
            <span className="text-right">
              <TimedSwap {...amount("SEK")} />
            </span>
          </div>
        </div>
      </div>
    </TimelineScene>
  );
}

/** The labels a Swedish PDF prints, turning from English to Swedish one after another. */
function SwedishLabelsArt() {
  return (
    <TimelineScene
      loopMs={LABELS_LOOP_MS}
      isDecorative
      className={cn(
        CARD,
        "flex max-w-[420px] flex-col gap-2 p-5 text-[13px] text-neutral-900",
      )}
    >
      {LABEL_ROWS.map((row, index) => {
        return (
          <div
            key={row.value}
            className="flex justify-between gap-4 border-b border-stone-100 pb-1.5 last:border-b-0"
          >
            <span lang="sv" className="font-semibold">
              <TimedSwap
                atMs={LABELS_SWAP_MS + index * LABELS_STAGGER_MS}
                from={row.label(EN)}
                to={row.label(SV)}
              />
            </span>
            <span className="text-stone-400">{row.value}</span>
          </div>
        );
      })}
    </TimelineScene>
  );
}

/**
 * 1234.56 turned into 1 234,56 kr one rule at a time: a space between thousands, a comma
 * before the öre, kr after the figure. The pieces are cut from the app's own formatting
 * of the amount, so they are what the Stripe-style template prints.
 */
function SwedishKronaFormatArt() {
  const formatted = formatCurrency({
    amount: AMOUNT,
    currency: "SEK",
    numberFormatLocale: "sv",
  });

  // "1 234,56 kr": the group separator, the decimal comma, and the currency after it
  const [, group = " ", decimal = ",", suffix = " kr"] =
    /^\d([^\d])\d{3}([^\d])\d{2}(.+)$/u.exec(formatted) ?? [];

  return (
    <TimelineScene
      loopMs={FORMAT_LOOP_MS}
      isDecorative
      className="flex w-full max-w-[520px] flex-col items-center gap-4"
    >
      <span className="flex items-baseline text-6xl font-extrabold tabular-nums tracking-tight">
        1
        <TimedSwap
          atMs={FORMAT_STEPS_MS[0]}
          from=","
          to={group}
          isLitOnChange
        />
        234
        <TimedSwap
          atMs={FORMAT_STEPS_MS[1]}
          from="."
          to={decimal}
          isLitOnChange
        />
        56
        <TimedShow
          atMs={FORMAT_STEPS_MS[2]}
          className="whitespace-pre text-4xl"
        >
          {suffix}
        </TimedShow>
      </span>
      <span className="flex flex-wrap justify-center gap-4 text-sm text-stone-600">
        {FORMAT_NOTES.map((note, index) => {
          return (
            <TimedShow key={note} atMs={FORMAT_STEPS_MS[index]}>
              <span className="border-b-2 border-sky-300">{note}</span>
            </TimedShow>
          );
        })}
      </span>
    </TimelineScene>
  );
}

/**
 * 1234 in Swedish words, a word at a time, then run together into one compound: ett and
 * tusen join as ettusen, two t's rather than three. The parts are checked against the
 * app's number-to-words in `swedish-compound-words.test.ts`.
 */
function SwedishCompoundWordsArt() {
  const joinAtMs =
    COMPOUND_PARTS.length * COMPOUND_GAP_MS + COMPOUND_JOIN_DELAY_MS;

  return (
    <TimelineScene
      loopMs={COMPOUND_LOOP_MS}
      isDecorative
      className="flex w-full max-w-[520px] flex-col items-center gap-4"
    >
      {/* one unbreakable word once joined, so smaller on a phone to fit its width */}
      <span
        lang="sv"
        className="flex items-baseline text-lg font-semibold sm:text-3xl"
      >
        {COMPOUND_PARTS.map((part, index) => {
          return (
            <span key={part} className="flex items-baseline">
              {index > 0 ? <TimedGap closeAtMs={joinAtMs} /> : null}
              <TimedShow atMs={index * COMPOUND_GAP_MS}>
                {part === "tusen" ? (
                  <TimedSwap atMs={joinAtMs} from="tusen" to="usen" />
                ) : (
                  part
                )}
              </TimedShow>
            </span>
          );
        })}
      </span>
      <TimedShow atMs={joinAtMs} className="text-sm text-stone-600">
        <span className="border-b-2 border-amber-300">
          ett + tusen → ettusen
        </span>
      </TimedShow>
    </TimelineScene>
  );
}

/** The same date on both templates: ISO on the default one, spelled out on Stripe-style. */
function SwedishDatesArt() {
  return (
    <ChipTour
      label="Template"
      options={[
        { label: "Default template", date: ISSUED },
        { label: "Stripe-style", date: longDate(ISSUED) },
      ].map((option) => {
        return {
          label: option.label,
          panel: (
            <div
              lang="sv"
              className="rounded bg-white p-6 text-center shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
            >
              <div className="text-xs text-stone-500">{SV.dateOfIssue}</div>
              <div className="mt-1 text-3xl font-bold tabular-nums tracking-tight">
                {option.date}
              </div>
            </div>
          ),
        };
      })}
    />
  );
}

/** The labels a Swedish PDF prints, beside their English, as content screen readers read. */
function SwedishTermsArt() {
  return (
    <dl className="m-0 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {TERMS.map((term) => {
        return (
          <div
            key={term.english}
            className="rounded-[14px] bg-stone-100 px-5 py-4"
          >
            <dt lang="sv" className="text-base font-semibold">
              {term.swedish(SV)}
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

/** A date as the Stripe-style template writes it in Swedish, e.g. "17 december 2025". */
function longDate(date: string) {
  return formatDateWithLocale({
    date,
    selectedDateFormat: LANGUAGE_TO_LONG_DATE_FORMAT.sv,
    language: "sv",
  });
}

/** A currency as the app's currency picker names it, e.g. "SEK kr Swedish Krona". */
function currencyLabel(currency: SupportedCurrencies) {
  return `${currency} ${CURRENCY_SYMBOLS[currency]} ${CURRENCY_TO_LABEL[currency]}`;
}

/** Typed wide: the catalog narrows each entry's label functions. */
const SV: TranslationSchema = INVOICE_PDF_TRANSLATIONS.sv;

const EN: TranslationSchema = INVOICE_PDF_TRANSLATIONS.en;

const AMOUNT = 1234.56;

const ISSUED = "2025-12-17";

const DUE = "2025-12-31";

/** The shape of a Swedish VAT number, with nothing a reader could take for a real one. */
const VAT_NUMBER_PLACEHOLDER = "SE000000000001";

const HERO_LOOP_MS = 7000;

const CURRENCY_SWITCH_MS = 1500;

const LABEL_ROWS = [
  {
    label: (t: TranslationSchema) => {
      return t.seller.name;
    },
    value: "Lindqvist Design AB",
  },
  {
    label: (t: TranslationSchema) => {
      return t.buyer.name;
    },
    value: "Kund Exempel AB",
  },
  {
    label: (t: TranslationSchema) => {
      return t.seller.vatNo;
    },
    value: VAT_NUMBER_PLACEHOLDER,
  },
  {
    label: (t: TranslationSchema) => {
      return t.invoiceItemsTable.vat;
    },
    value: "25%",
  },
  {
    label: (t: TranslationSchema) => {
      return t.paymentTotals.toPay;
    },
    value: "1 234,56 SEK",
  },
] as const;

const LABELS_LOOP_MS = 5600;

const LABELS_SWAP_MS = 1800;

const LABELS_STAGGER_MS = 160;

const FORMAT_LOOP_MS = 6000;

/** When each formatting rule lands: the group space, the decimal comma, then kr. */
const FORMAT_STEPS_MS = [900, 1700, 2500] as const;

const FORMAT_NOTES = [
  "space between thousands",
  "comma before the öre",
  "kr after the figure",
] as const;

/** 1234 in Swedish, part by part: run together, with one t dropped, it is ettusentvåhundratrettiofyra. */
export const COMPOUND_PARTS = [
  "ett",
  "tusen",
  "två",
  "hundra",
  "trettio",
  "fyra",
] as const;

const COMPOUND_LOOP_MS = 6500;

const COMPOUND_GAP_MS = 320;

const COMPOUND_JOIN_DELAY_MS = 500;

/** The feature's glossary: each Swedish label from the catalog, with its English. */
const TERMS = [
  {
    swedish: (t: TranslationSchema) => {
      return t.stripe.invoice;
    },
    english: "Invoice",
  },
  {
    swedish: (t: TranslationSchema) => {
      return `${t.seller.name} / ${t.buyer.name}`;
    },
    english: "Seller / Buyer",
  },
  {
    swedish: (t: TranslationSchema) => {
      return `${t.invoiceItemsTable.vat} · ${t.seller.vatNo}`;
    },
    english: "VAT · VAT number",
  },
  {
    swedish: (t: TranslationSchema) => {
      return t.paymentInfo.paymentDate;
    },
    english: "Due date",
  },
  {
    swedish: (t: TranslationSchema) => {
      return t.paymentTotals.toPay;
    },
    english: "Amount to pay",
  },
  {
    swedish: (t: TranslationSchema) => {
      return t.seller.accountNumber;
    },
    english: "Account number",
  },
] as const;
