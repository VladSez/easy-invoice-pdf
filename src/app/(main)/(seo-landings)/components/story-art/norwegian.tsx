import {
  getDefaultInvoiceNumberLabel,
  INVOICE_PDF_TRANSLATIONS,
} from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import type { TranslationSchema } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations-schema";
import {
  formatAmount,
  formatAmountInWordsWithCurrency,
} from "@/app/(main)/(app)/utils/format-amount";
import { formatCurrency } from "@/app/(main)/(app)/utils/format-currency";
import { formatDateWithLocale } from "@/app/(main)/(app)/utils/format-date-with-locale";
import { LANGUAGE_TO_LONG_DATE_FORMAT } from "@/app/schema";
import { RoughAnnotation } from "@/components/rough-annotation";
import { cn } from "@/lib/utils";
import { numberToWords } from "@/utils/number-to-words";

import {
  TimedMark,
  TimedShow,
  TimedStrike,
  TimedSwap,
  TimedTyping,
  TimelineScene,
} from "./motion/timeline-scene";
import { CARD, MockField, MockSectionTitle, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/norwegian-invoice-generator`. Every Norwegian word on the drawn PDFs
 * is read from the `nb` entry of the PDF catalog, and every amount, date and number in
 * words from the app's own formatters. The steps dwell on what sets Norwegian apart from
 * its neighbour on the Swedish page: og in the total, the point after the day, Bokmål
 * spelling.
 */
export const NORWEGIAN_STORY_ART = {
  steps: {
    "norwegian-totals": NorwegianTotalsArt,
    "norwegian-og": NorwegianOgArt,
    "norwegian-ordinal": NorwegianOrdinalArt,
    "norwegian-spelling": NorwegianSpellingArt,
  },
  heroScenes: {
    "norwegian-nok-pdf": NorwegianNokHeroScene,
  },
  features: {
    "norwegian-terms": NorwegianTermsArt,
  },
} as const satisfies StoryArtModule;

/**
 * The seller's organisation number typed into the form, landing under Selger on the
 * Norwegian PDF beside its Org.nr label. On a phone the form drops away.
 */
function NorwegianNokHeroScene() {
  const total = formatAmount({ amount: TOTAL, numberFormatLocale: "nb" });

  return (
    <TimelineScene
      loopMs={HERO_LOOP_MS}
      className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
    >
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="Seller Information" isOpen />
        <MockField label="Name" value="Fjord Studio AS" />
        <MockField label="Tax number label" value={NB.seller.vatNo} />
        <MockField
          label="Tax number"
          isFocused
          value={
            <TimedTyping atMs={ORG_TYPING_MS} text={ORG_NUMBER} hasCaret />
          }
        />
        <MockField
          label="PDF language"
          value="Norwegian (Norsk bokmål)"
          isSelect
        />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div
          lang="nb"
          className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="text-[15px] font-bold">
              {getDefaultInvoiceNumberLabel("nb", "default")}{" "}
              <span className="whitespace-nowrap">1/11-2026</span>
            </div>
            <div className="text-right text-[7.5px]">
              {NB.dateOfIssue}: <b>{ISSUED}</b>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            <div className="min-w-0">
              <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
                {NB.seller.name}
              </div>
              <div className="mt-[5px] text-[9.5px] font-bold">
                Fjord Studio AS
              </div>
              <div>
                {NB.seller.vatNo}:{" "}
                <b>
                  <TimedTyping atMs={ORG_TYPING_MS} text={ORG_NUMBER} />
                </b>
              </div>
            </div>
            <div className="min-w-0">
              <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
                {NB.buyer.name}
              </div>
              <div className="mt-[5px] text-[9.5px] font-bold">
                Kunde Eksempel AS
              </div>
              <div>Karl Johans gate 1, Oslo</div>
            </div>
          </div>
          <table className="mt-3.5 w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="text-center font-bold">
                <th className={PDF_CELL}>
                  {NB.invoiceItemsTable.nameOfGoodsService}
                </th>
                <th className={PDF_CELL}>{NB.invoiceItemsTable.vat}</th>
                <th className={PDF_CELL}>{NB.invoiceItemsTable.sum}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={PDF_CELL}>Webdesign</td>
                <td className={cn(PDF_CELL, "text-center")}>{TAX_RATE}%</td>
                <td className={cn(PDF_CELL, "text-right")}>{total}</td>
              </tr>
            </tbody>
          </table>
          <div className="mt-3.5 text-[11px] font-bold underline">
            {NB.paymentTotals.toPay}: {total} NOK
          </div>
          <div className="mt-[3px]">
            {NB.paymentTotals.amountInWords}: <b>{totalInWords()}</b>
          </div>
        </div>
      </div>
    </TimelineScene>
  );
}

/**
 * The totals a Norwegian PDF prints, as a part payment comes in: Betalt fills in and
 * Gjenstår å betale drops to what is left.
 */
function NorwegianTotalsArt() {
  return (
    <TimelineScene
      loopMs={TOTALS_LOOP_MS}
      isDecorative
      className={cn(CARD, "flex w-full max-w-[420px] flex-col gap-2.5 p-5")}
    >
      <div lang="nb" className="flex flex-col gap-2.5 text-[13px]">
        <div className="flex justify-between text-neutral-600">
          {NB.paymentTotals.toPay}
          <b className="text-neutral-900">{nok(TOTAL)}</b>
        </div>
        <div className="flex justify-between text-neutral-600">
          {NB.paymentTotals.paid}
          <b className="text-neutral-900">
            <TimedSwap
              atMs={PAYMENT_MS}
              from={nok(0)}
              to={nok(PAID)}
              isLitOnChange
            />
          </b>
        </div>
        <div className="flex justify-between font-semibold">
          {NB.paymentTotals.leftToPay}
          <b>
            <TimedSwap
              atMs={PAYMENT_MS}
              from={nok(TOTAL)}
              to={nok(TOTAL - PAID)}
              isLitOnChange
            />
          </b>
        </div>
      </div>
    </TimelineScene>
  );
}

/**
 * 1234 in Bokmål, a word at a time, with og marked where it brings in the last group;
 * then the Swedish spelling under it, run together into one word, for contrast.
 */
function NorwegianOgArt() {
  const words = (numberToWords({ value: WORDS_VALUE, language: "nb" }) ?? "")
    .split(" ")
    .filter(Boolean);

  const markAtMs = words.length * WORD_GAP_MS + MARK_DELAY_MS;

  return (
    <TimelineScene
      loopMs={WORDS_LOOP_MS}
      isDecorative
      className="flex w-full max-w-[520px] flex-col items-center gap-4"
    >
      <span
        lang="nb"
        className="flex flex-wrap justify-center gap-x-2.5 text-3xl font-semibold"
      >
        {words.map((word, index) => {
          return (
            <TimedShow key={index} atMs={index * WORD_GAP_MS}>
              {word === "og" ? (
                <TimedMark atMs={markAtMs} markClassName="bg-red-200">
                  {word}
                </TimedMark>
              ) : (
                word
              )}
            </TimedShow>
          );
        })}
      </span>
      <TimedShow
        atMs={markAtMs + SWEDISH_DELAY_MS}
        className="text-sm text-stone-500"
      >
        Svenska:{" "}
        <span lang="sv">
          {numberToWords({ value: WORDS_VALUE, language: "sv" })}
        </span>
      </TimedShow>
    </TimelineScene>
  );
}

/**
 * A date as the Stripe-style template writes it in Norwegian, with the ordinal point
 * after the day circled, drawn as it scrolls in.
 */
function NorwegianOrdinalArt() {
  const date = formatDateWithLocale({
    date: ISSUED,
    selectedDateFormat: LANGUAGE_TO_LONG_DATE_FORMAT.nb,
    language: "nb",
  });

  // "17. desember 2025": the day, its point, and the rest
  const pointAt = date.indexOf(".");

  return (
    <div
      aria-hidden="true"
      lang="nb"
      className="text-5xl font-extrabold tracking-tight sm:text-6xl"
    >
      {pointAt === -1 ? (
        date
      ) : (
        <>
          {date.slice(0, pointAt)}
          <RoughAnnotation
            type="circle"
            color={ORDINAL_MARK_COLOR}
            delayMs={ORDINAL_MARK_DELAY_MS}
            animationDuration={900}
            strokeWidth={3}
            padding={10}
          >
            .
          </RoughAnnotation>
          {date.slice(pointAt + 1)}
        </>
      )}
    </div>
  );
}

/** Today's Bokmål numbers beside the older forms they replace, struck through. */
function NorwegianSpellingArt() {
  return (
    <TimelineScene
      loopMs={SPELLING_LOOP_MS}
      isDecorative
      className="grid w-full max-w-[460px] grid-cols-2 gap-3"
    >
      {SPELLINGS.map((spelling) => {
        return (
          <div
            key={spelling.value}
            className={cn(CARD, "flex flex-col gap-1 p-5")}
          >
            <span className="text-[13px] text-stone-500">{spelling.value}</span>
            <b lang="nb" className="text-3xl">
              {numberToWords({ value: spelling.value, language: "nb" })}
            </b>
            <span lang="nb" className="text-base">
              <TimedStrike atMs={STRIKE_MS}>{spelling.older}</TimedStrike>
            </span>
          </div>
        );
      })}
    </TimelineScene>
  );
}

/** The labels a Norwegian PDF prints, beside their English, as content screen readers read. */
function NorwegianTermsArt() {
  return (
    <dl className="m-0 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {TERMS.map((term) => {
        return (
          <div
            key={term.english}
            className="rounded-[14px] bg-stone-100 px-5 py-4"
          >
            <dt lang="nb" className="text-base font-semibold">
              {term.norwegian(NB)}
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

/** An amount in kroner as the Stripe-style template writes it in Norwegian. */
function nok(amount: number) {
  return formatCurrency({ amount, currency: "NOK", numberFormatLocale: "nb" });
}

/** The hero's total in Bokmål words, as the default template prints it. */
function totalInWords() {
  const cents = Math.round(TOTAL * 100);

  return formatAmountInWordsWithCurrency({
    amountInWords:
      numberToWords({ value: Math.floor(cents / 100), language: "nb" }) ?? "",
    currency: "NOK",
    fractionalPart: String(cents % 100).padStart(2, "0"),
  });
}

/** Typed wide: the catalog narrows each entry's label functions. */
const NB: TranslationSchema = INVOICE_PDF_TRANSLATIONS.nb;

/** 987,65 net at Norway's 25% MVA comes to 1 234,56. */
const NET = 987.65;

const TAX_RATE = 25;

const TOTAL = Math.round(NET * (1 + TAX_RATE / 100) * 100) / 100;

const PAID = 500;

const ISSUED = "2025-12-17";

/** The shape of an organisation number, with nothing a reader could take for a real one. */
const ORG_NUMBER = "000 000 000";

const HERO_LOOP_MS = 7000;

const ORG_TYPING_MS = 500;

const TOTALS_LOOP_MS = 6000;

const PAYMENT_MS = 1600;

const WORDS_VALUE = 1234;

const WORDS_LOOP_MS = 7000;

const WORD_GAP_MS = 300;

const MARK_DELAY_MS = 400;

const SWEDISH_DELAY_MS = 600;

/** red-600, the red of the Norwegian flag. */
const ORDINAL_MARK_COLOR = "rgb(220 38 38)";

const ORDINAL_MARK_DELAY_MS = 300;

/** The numbers whose spelling changed, and the older forms Bokmål also allows. */
export const SPELLINGS = [
  { value: 7, older: "syv" },
  { value: 20, older: "tyve" },
] as const;

const SPELLING_LOOP_MS = 5000;

const STRIKE_MS = 1200;

/** The feature's glossary: each Norwegian label from the catalog, with its English. */
const TERMS = [
  {
    norwegian: (t: TranslationSchema) => {
      return t.stripe.invoice;
    },
    english: "Invoice",
  },
  {
    norwegian: (t: TranslationSchema) => {
      return `${t.seller.name} / ${t.buyer.name}`;
    },
    english: "Seller / Buyer",
  },
  {
    norwegian: (t: TranslationSchema) => {
      return `${t.invoiceItemsTable.vat} · ${t.seller.vatNo}`;
    },
    english: "VAT · Organisation number",
  },
  {
    norwegian: (t: TranslationSchema) => {
      return t.paymentInfo.paymentDate;
    },
    english: "Due date",
  },
  {
    norwegian: (t: TranslationSchema) => {
      return t.paymentTotals.toPay;
    },
    english: "Amount to pay",
  },
  {
    norwegian: (t: TranslationSchema) => {
      return t.seller.accountNumber;
    },
    english: "Account number",
  },
] as const;
