import { Download, Link2 } from "lucide-react";
import Link from "next/link";

import { GITHUB_URL } from "@/config";
import { cn } from "@/lib/utils";

import {
  TypedSellerField,
  TypedSellerScene,
  TypedSellerText,
} from "./motion/typed-seller-scene";
import {
  CARD,
  MockField,
  MockParty,
  MockSectionTitle,
  PDF_CELL,
} from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/invoice-generator-no-login`, and the default hero scene every story
 * landing gets unless its definition names another.
 */
export const NO_LOGIN_STORY_ART = {
  steps: {
    "blank-invoice": BlankInvoiceArt,
    "live-preview": LivePreviewArt,
    "download-or-share": DownloadOrShareArt,
    "privacy-facts": PrivacyFactsArt,
  },
  heroScenes: {
    "invoice-form": InvoiceFormHeroScene,
  },
  features: {},
} as const satisfies StoryArtModule;

/**
 * The form beside the PDF it makes, as the app shows them. On a phone the form drops
 * away and the PDF is left on its own, which is also what the app itself shows first.
 */
function InvoiceFormHeroScene() {
  return (
    <TypedSellerScene
      seller={HERO_SELLER}
      className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
    >
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="Seller Information" isOpen />
        <div className="text-[10px] font-semibold tracking-[0.08em] text-slate-500">
          BUSINESS
        </div>
        <TypedSellerField field="name" label="Name" />
        <TypedSellerField field="address" label="Address" />
        <TypedSellerField field="email" label="Email" />
        <div className="my-0.5 h-px bg-gray-200" />
        <MockSectionTitle title="Buyer Information" isOpen={false} />
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <div className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
          <div className="flex items-start justify-between gap-3">
            <div className="text-[15px] font-bold">
              Invoice No. of: 1/11-2026
            </div>
            <div className="text-right text-[7.5px]">
              Date of issue: <b>2026-11-25</b>
              <br />
              Date of service: <b>2026-11-30</b>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-[18px]">
            <MockParty
              heading="Seller"
              name={<TypedSellerText field="name" />}
              address={<TypedSellerText field="address" />}
              email={<TypedSellerText field="email" />}
            />
            <MockParty
              heading="Buyer"
              name="Client Company Ltd"
              address="45 Market Road, Manchester"
              email="accounts@example.com"
            />
          </div>
          <table className="mt-3.5 w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="text-center font-bold">
                {[
                  "No",
                  "Name of goods/service",
                  "Qty",
                  "Net price",
                  "VAT",
                  "VAT amount",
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
                <td className={PDF_CELL}>Website design</td>
                <td className={cn(PDF_CELL, "text-right")}>1</td>
                <td className={cn(PDF_CELL, "text-right")}>2,400.00</td>
                <td className={cn(PDF_CELL, "text-center")}>20%</td>
                <td className={cn(PDF_CELL, "text-right")}>480.00</td>
                <td className={cn(PDF_CELL, "text-right")}>2,880.00</td>
              </tr>
              <tr>
                <td colSpan={7} className={cn(PDF_CELL, "text-right")}>
                  SUM: <b>2,880.00</b>
                </td>
              </tr>
            </tbody>
          </table>
          <div className="mt-3.5 text-[11px] font-bold underline">
            To pay: 2,880.00 EUR
          </div>
          <div className="mt-[3px]">
            Amount in words:{" "}
            <b>two thousand eight hundred and eighty EUR 00/100</b>
          </div>
        </div>
      </div>
    </TypedSellerScene>
  );
}

/** The General Information card as a new visitor finds it: already numbered and dated. */
function BlankInvoiceArt() {
  return (
    <div
      className={cn(CARD, "flex max-w-[400px] flex-col gap-3 p-5")}
      aria-hidden="true"
    >
      <MockSectionTitle title="General Information" isOpen />
      <div className="grid grid-cols-2 gap-2.5">
        <MockField label="Template" value="Default" isSelect />
        <MockField label="PDF language" value="English" isSelect />
      </div>
      <MockField label="Currency" value="EUR € Euro" />
      <div className="grid grid-cols-2 gap-2.5">
        <MockField label="Invoice number" value="1/11-2026" />
        <MockField label="Date of issue" value="2026-11-25" />
      </div>
    </div>
  );
}

/** An item being edited, and the row it fills in the PDF, highlighted. */
function LivePreviewArt() {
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
        <span className="text-[15px] font-semibold text-slate-900">
          Invoice Items
        </span>
        <MockField label="Name" value="Website design" />
        <div className="grid grid-cols-2 gap-2">
          <MockField label="Unit price" value="2400" isFocused />
          <MockField label="VAT" value="20" />
        </div>
      </div>
      <div className="min-w-0 flex-[1.3_1_260px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <table className="w-full border-collapse text-[8px]">
          <thead>
            <tr className="text-center font-bold">
              {["No", "Name", "Net price", "VAT", "Pre-tax"].map((heading) => {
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
              <td className={PDF_CELL}>1.</td>
              <td className={PDF_CELL}>Website design</td>
              <td className={cn(PDF_CELL, "text-right")}>2,400.00</td>
              <td className={cn(PDF_CELL, "text-center")}>20%</td>
              <td className={cn(PDF_CELL, "text-right")}>2,880.00</td>
            </tr>
            <tr>
              <td colSpan={5} className={cn(PDF_CELL, "text-right")}>
                SUM: <b>2,880.00</b>
              </td>
            </tr>
          </tbody>
        </table>
        <div className="mt-3 text-xs font-bold underline">
          To pay: 2,880.00 EUR
        </div>
        <div className="mt-0.5">
          Left to pay: <b>2,880.00 EUR</b>
        </div>
      </div>
    </div>
  );
}

/** The two ways out of the app: the PDF, and a link that was just copied. */
function DownloadOrShareArt() {
  return (
    <div
      className={cn(
        CARD,
        "my-2 flex max-w-[440px] flex-col gap-3.5 p-5 md:my-4",
      )}
      aria-hidden="true"
    >
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex h-[38px] items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 text-sm text-slate-900">
          <Link2 className="size-3.5" />
          Get link
        </span>
        <span className="inline-flex h-[38px] min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-lg bg-slate-900 px-3.5 text-sm text-white">
          <Download className="size-3.5" />
          Download PDF in English
        </span>
      </div>
      <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-[9px] text-xs text-slate-600 shadow-[inset_0_0_0_1px_#e5e7eb]">
        <Link2 className="size-[13px] flex-none" />
        <span className="min-w-0 truncate">
          easyinvoicepdf.com/?data=N4IgjCBcIGoIIBUQBoQGYohSALFAL…
        </span>
        <span className="flex-none font-semibold text-slate-900">Copied</span>
      </div>
    </div>
  );
}

/**
 * Where the invoice goes, as plain facts. Unlike the other drawings this is real
 * content, so it is a list screen readers can read rather than a hidden picture.
 */
function PrivacyFactsArt() {
  return (
    <dl
      className={cn(
        CARD,
        "my-0 max-w-[480px] px-[22px] py-1.5 text-sm md:my-2",
      )}
    >
      {PRIVACY_FACTS.map((fact) => {
        return (
          <div
            key={fact.label}
            className="flex justify-between gap-4 border-b border-neutral-200/70 py-3.5 last:border-b-0"
          >
            <dt className="text-neutral-600">{fact.label}</dt>
            <dd className="text-right font-semibold">
              {fact.label === "Source code" ? (
                <Link
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
                >
                  {fact.value}
                </Link>
              ) : (
                fact.value
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The seller the hero types in, field by field. */
const HERO_SELLER = {
  name: "Alex Morgan Design",
  address: "12 High Street, London",
  email: "hello@example.com",
} as const;

const PRIVACY_FACTS = [
  { label: "Invoice data uploaded", value: "None" },
  { label: "Where the PDF is made", value: "In your browser" },
  { label: "Where your draft is saved", value: "This browser" },
  { label: "Source code", value: "Public on GitHub" },
] as const;
