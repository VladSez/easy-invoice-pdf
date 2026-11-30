import { Check, Minus } from "lucide-react";

import { INVOICE_PDF_TRANSLATIONS } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import type { TranslationSchema } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations-schema";
import { formatCurrency } from "@/app/(main)/(app)/utils/format-currency";
import { formatDateWithLocale } from "@/app/(main)/(app)/utils/format-date-with-locale";
import {
  LANGUAGE_TO_LONG_DATE_FORMAT,
  type SupportedCurrencies,
  type SupportedLanguages,
} from "@/app/schema";
import { cn } from "@/lib/utils";
import { STRIPE_TEMPLATE_PATHNAME } from "@/utils/invoice-app-url";

import { StoryComparisonTable } from "./comparison-table";
import { ChipTour } from "./motion/chip-tour";
import {
  TimedShow,
  TimedStrike,
  TimedSwap,
  TimelineScene,
} from "./motion/timeline-scene";
import { CARD, MockField, MockSectionTitle } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/stripe-invoice-alternative`. The drawn invoices are the Stripe-style
 * template, with its labels read from the PDF catalog and its amounts and dates from the
 * app's own formatters.
 */
export const STRIPE_ALTERNATIVE_STORY_ART = {
  steps: {
    "stripe-no-setup": StripeNoSetupArt,
    "stripe-languages": StripeLanguagesArt,
    "stripe-part-paid": StripePartPaidArt,
    "stripe-not-billing": StripeNotBillingArt,
  },
  heroScenes: {
    "stripe-logo-drop": StripeLogoDropHeroScene,
  },
  features: {
    "stripe-comparison": StripeComparisonArt,
  },
} as const satisfies StoryArtModule;

/**
 * The form beside the Stripe-style PDF. A logo file is dropped onto the Logo field and
 * lands in the invoice's top corner. On a phone the form drops away and the logo simply
 * arrives on the PDF.
 */
function StripeLogoDropHeroScene() {
  const amount = usd(AMOUNT);

  const due = longDate({ date: DUE, language: "en" });

  return (
    <TimelineScene
      loopMs={HERO_LOOP_MS}
      className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
    >
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="Seller Information" isOpen />
        <div className="flex flex-col gap-[5px] text-xs text-gray-900">
          Logo
          <span className="rounded-md border border-dashed border-slate-300 px-2.5 py-3 text-center text-[12.5px] text-slate-600">
            <TimedSwap
              atMs={LOGO_DROP_MS}
              from="JPEG, PNG or WebP, up to 3MB"
              to="logo.png"
            />
          </span>
        </div>
        <MockField label="Name" value={SELLER.name} />
        <MockField
          label="Currency"
          value="USD $ United States Dollar"
          isSelect
        />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div className="bg-white px-6 pb-7 pt-6 text-[9.5px] leading-normal text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
          <div className="flex items-start justify-between">
            <div className="text-xl font-bold tracking-tight">
              {EN.stripe.invoice}
            </div>
            <TimedShow atMs={LOGO_DROP_MS + LOGO_LAND_DELAY_MS} variant="pop">
              {/* a lettermark standing in for the seller's own logo file */}
              <span className="flex size-9 items-center justify-center rounded-lg bg-[#635bff] text-lg font-extrabold text-white">
                N
              </span>
            </TimedShow>
          </div>
          <dl className="m-0 mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-neutral-600">
            <dt>{EN.stripe.invoiceNumber}</dt>
            <dd className="m-0 font-semibold text-neutral-900">1/11-2026</dd>
            <dt>{EN.stripe.dateOfIssue}</dt>
            <dd className="m-0 font-semibold text-neutral-900">
              {longDate({ date: ISSUED, language: "en" })}
            </dd>
            <dt>{EN.stripe.dateDue}</dt>
            <dd className="m-0 font-semibold text-neutral-900">{due}</dd>
          </dl>
          <div className="mt-3.5 grid grid-cols-2 gap-[18px]">
            <div>
              <b>{SELLER.name}</b>
              <br />
              {SELLER.address}
            </div>
            <div>
              <b>{EN.stripe.billTo}</b>
              <br />
              Harbour Coffee Co
              <br />2 Quay Street, Bristol
            </div>
          </div>
          <div className="mt-4 text-base font-bold">
            {amount} {EN.stripe.due} {due}
          </div>
          <div className="mt-3.5 grid grid-cols-[1fr_44px_80px] border-b border-neutral-200 py-1.5 text-neutral-500">
            <span>{EN.stripe.description}</span>
            <span>{EN.stripe.qty}</span>
            <span className="text-right">{EN.stripe.amount}</span>
          </div>
          <div className="grid grid-cols-[1fr_44px_80px] py-1.5">
            <span>Brand identity design</span>
            <span>1</span>
            <span className="text-right">{amount}</span>
          </div>
        </div>
      </div>
    </TimelineScene>
  );
}

/** What Stripe asks for before an invoice exists, struck off, beside the one step here. */
function StripeNoSetupArt() {
  return (
    <TimelineScene
      loopMs={SETUP_LOOP_MS}
      isDecorative
      className="grid w-full max-w-[540px] items-center gap-4 sm:grid-cols-2"
    >
      <div className={cn(CARD, "flex flex-col gap-2.5 p-5 text-sm")}>
        <span className="text-[13px] font-semibold text-stone-500">
          Before Stripe prints an invoice
        </span>
        {STRIPE_SETUP.map((item, index) => {
          return (
            <TimedStrike
              key={item}
              atMs={SETUP_FIRST_STRIKE_MS + index * SETUP_STRIKE_GAP_MS}
            >
              {item}
            </TimedStrike>
          );
        })}
      </div>
      <div className="flex flex-col gap-2.5 rounded-xl bg-neutral-950 p-5 text-sm text-white">
        <span className="text-[13px] font-semibold text-neutral-400">Here</span>
        <span className="flex items-center gap-2">
          <Check className="size-4 text-green-400" strokeWidth={2.8} />
          Open the page, start typing
        </span>
      </div>
    </TimelineScene>
  );
}

/**
 * The amount due and its date, as the Stripe-style template writes them in three
 * languages, each in that country's currency.
 */
function StripeLanguagesArt() {
  return (
    <ChipTour
      label="PDF language"
      options={LANGUAGES.map((option) => {
        const t: TranslationSchema = INVOICE_PDF_TRANSLATIONS[option.language];

        return {
          label: option.label,
          panel: (
            <div
              lang={option.language}
              className="rounded bg-white p-6 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
            >
              <span className="text-2xl font-bold tracking-tight">
                {formatCurrency({
                  amount: AMOUNT,
                  currency: option.currency,
                  numberFormatLocale: option.language,
                })}
              </span>{" "}
              <span className="text-[15px] text-stone-600">
                {t.stripe.due}{" "}
                {longDate({ date: DUE, language: option.language })}
              </span>
            </div>
          ),
        };
      })}
    />
  );
}

/** A deposit coming in: Paid fills in and Left to pay drops to the rest. */
function StripePartPaidArt() {
  return (
    <TimelineScene
      loopMs={PAID_LOOP_MS}
      isDecorative
      className={cn(
        CARD,
        "flex w-full max-w-[400px] flex-col gap-2.5 p-5 text-sm",
      )}
    >
      <div className="flex justify-between text-neutral-600">
        {EN.paymentTotals.toPay}
        <b className="text-neutral-900">{usd(AMOUNT)}</b>
      </div>
      <div className="flex justify-between text-neutral-600">
        {EN.paymentTotals.paid}
        <b className="text-neutral-900">
          <TimedSwap
            atMs={PAYMENT_MS}
            from={usd(0)}
            to={usd(DEPOSIT)}
            isLitOnChange
          />
        </b>
      </div>
      <div className="flex justify-between font-semibold">
        {EN.paymentTotals.leftToPay}
        <b>
          <TimedSwap
            atMs={PAYMENT_MS}
            from={usd(AMOUNT)}
            to={usd(AMOUNT - DEPOSIT)}
            isLitOnChange
          />
        </b>
      </div>
    </TimelineScene>
  );
}

/** What the generator does and what it leaves to billing software, as plain content. */
function StripeNotBillingArt() {
  return (
    <div className="grid w-full max-w-[540px] gap-4 sm:grid-cols-2">
      {SCOPE.map((column) => {
        const Icon = column.isDone ? Check : Minus;

        return (
          <div
            key={column.heading}
            className={cn(
              "rounded-xl p-5",
              column.isDone ? CARD : "bg-white/60",
            )}
          >
            <h4 className="m-0 text-sm font-semibold">{column.heading}</h4>
            <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-sm">
              {column.items.map((item) => {
                return (
                  <li
                    key={item}
                    className={cn(
                      "flex items-start gap-2",
                      column.isDone ? null : "text-stone-600",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 size-4 flex-none",
                        column.isDone ? "text-emerald-600" : "text-stone-400",
                      )}
                      strokeWidth={2.6}
                    />
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** The generator against Stripe Invoicing, in the story landings' comparison table. */
function StripeComparisonArt() {
  return (
    <StoryComparisonTable
      variant="versus"
      columns={[
        { title: "EasyInvoicePDF", subtitle: "An invoice generator" },
        { title: "Stripe Invoicing", subtitle: "Part of a payments platform" },
      ]}
      rows={COMPARISON_ROWS}
      cta={{
        href: STRIPE_TEMPLATE_PATHNAME,
        label: "Create an invoice",
        slug: "stripe-invoice-alternative",
      }}
    />
  );
}

/** An amount in US dollars as the Stripe-style template writes it in English. */
function usd(amount: number) {
  return formatCurrency({ amount, currency: "USD", numberFormatLocale: "en" });
}

interface LongDateArgs {
  date: string;
  language: SupportedLanguages;
}

/** A date as the Stripe-style template spells it in `language`. */
function longDate({ date, language }: LongDateArgs) {
  return formatDateWithLocale({
    date,
    selectedDateFormat: LANGUAGE_TO_LONG_DATE_FORMAT[language],
    language,
  });
}

/** Typed wide: the catalog narrows each entry's label functions. */
const EN: TranslationSchema = INVOICE_PDF_TRANSLATIONS.en;

const AMOUNT = 1234.56;

const DEPOSIT = 500;

const ISSUED = "2025-12-17";

const DUE = "2025-12-31";

const SELLER = {
  name: "Northside Studio Ltd",
  address: "14 Mill Lane, Leeds",
} as const;

const HERO_LOOP_MS = 7000;

const LOGO_DROP_MS = 1200;

/** The logo lands on the PDF a beat after it is dropped on the form. */
const LOGO_LAND_DELAY_MS = 250;

const STRIPE_SETUP = [
  "Create a Stripe account",
  "Verify your business details",
  "Add products and prices",
  "Find your way around the dashboard",
] as const;

const SETUP_LOOP_MS = 6000;

const SETUP_FIRST_STRIKE_MS = 700;

const SETUP_STRIKE_GAP_MS = 450;

const LANGUAGES = [
  { label: "English", language: "en", currency: "USD" },
  { label: "Svenska", language: "sv", currency: "SEK" },
  { label: "Deutsch", language: "de", currency: "EUR" },
] as const satisfies readonly {
  label: string;
  language: SupportedLanguages;
  currency: SupportedCurrencies;
}[];

const PAID_LOOP_MS = 6000;

const PAYMENT_MS = 1600;

const SCOPE = [
  {
    heading: "Does",
    isDone: true,
    items: [
      "Lays out the invoice",
      "Renders the PDF on your device",
      "Sends a share link to the invoice",
    ],
  },
  {
    heading: "Leaves to billing software",
    isDone: false,
    items: [
      "Card payments",
      "Reminders and reconciliation",
      "Ledgers and tax filing",
    ],
  },
] as const;

/** The page's comparison, with the better answer for someone who needs only the PDF. */
const COMPARISON_ROWS = [
  {
    feature: "Account before the first invoice",
    first: "None",
    second: "Required",
    better: "first",
  },
  {
    feature: "Business details verified first",
    first: "No",
    second: "Yes",
    better: "first",
  },
  { feature: "Stripe-style layout", first: "Yes", second: "Yes" },
  {
    feature: "Invoice data stays on your device",
    first: "Yes",
    second: "No",
    better: "first",
  },
  // the row Stripe wins, marked as such
  {
    feature: "Collects card payments",
    first: "No",
    second: "Yes",
    better: "second",
  },
  { feature: "Price", first: "Free", second: "Paid", better: "first" },
] as const;
