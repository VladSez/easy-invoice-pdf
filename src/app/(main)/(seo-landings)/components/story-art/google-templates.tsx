import { ChevronRight, FileText } from "lucide-react";

import { cn } from "@/lib/utils";

import { StoryComparisonTable } from "./comparison-table";
import { BracketsArt, TotalLine } from "./office-templates";
import { CARD } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/invoice-template-google-docs`: the US template in Google Docs, and the
 * Google screens a visitor goes through to copy it and download the PDF. The files are
 * the Word and Excel templates converted, so the drawings share their parts.
 */
export const GOOGLE_TEMPLATES_STORY_ART = {
  steps: {
    "google-make-copy": GoogleMakeCopyArt,
    "google-doc-brackets": GoogleDocBracketsArt,
    "google-doc-totals": GoogleDocTotalsArt,
    "google-download-pdf": GoogleDownloadPdfArt,
  },
  heroScenes: {},
  heroFiles: {
    "google-document": GoogleDocumentHeroArt,
  },
  features: {
    "google-docs-vs-sheets": GoogleDocsVsSheetsArt,
  },
} as const satisfies StoryArtModule;

/** The US template open in Google Docs, placeholders and all. */
function GoogleDocumentHeroArt() {
  return (
    <div className={cn(CARD, "max-w-[720px] overflow-hidden text-[12px]")}>
      <div className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3">
        <FileText
          aria-hidden="true"
          className="size-6 flex-none text-[#4285f4]"
          strokeWidth={1.75}
        />
        <div className="min-w-0">
          <div className="truncate text-[14px]">Invoice template (US)</div>
          <div className="flex gap-3 text-neutral-600">
            {["File", "Edit", "View", "Insert", "Format"].map((menu) => {
              return <span key={menu}>{menu}</span>;
            })}
          </div>
        </div>
      </div>
      <div className="bg-neutral-100 px-3 pt-4 sm:px-10 sm:pt-6">
        <div className="bg-white px-5 py-6 leading-[1.5] shadow-[0_0_0_1px_#e5e5e5] sm:px-10 sm:py-9">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <b className="text-[26px] leading-none tracking-[-0.01em]">
              INVOICE
            </b>
            <div className="text-neutral-600 sm:text-right">
              Invoice no. [001]
              <br />
              Date of issue [MM/DD/YYYY]
              <br />
              Due date [MM/DD/YYYY]
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <b>From</b>
              <div className="text-neutral-600">
                [Your name or business name]
                <br />
                [Street address]
                <br />
                [City, State ZIP]
              </div>
            </div>
            <div>
              <b>Bill to</b>
              <div className="text-neutral-600">
                [Client name]
                <br />
                [Street address]
                <br />
                [City, State ZIP]
              </div>
            </div>
          </div>
          <DocItemsTable
            className="mt-6"
            lines={[
              ["[What you did]", "", "", ""],
              ["", "", "", ""],
            ]}
          />
          <div className="ml-auto mt-4 flex w-[200px] flex-col gap-1">
            <TotalLine label="Subtotal" value="$" />
            <TotalLine label="Sales tax [0%]" value="$" />
            <TotalLine label="Total due (USD)" value="$" isTotal />
          </div>
          <div className="mt-5 text-neutral-600">
            <b className="text-neutral-900">Payment details</b>
            <br />
            [Routing number (ACH)] · [Account number]
          </div>
          <div className="mt-6 text-[10px] text-neutral-500">
            Made with easyinvoicepdf.com
          </div>
        </div>
      </div>
    </div>
  );
}

interface DocItemsTableProps {
  /** Description, quantity, unit price and amount of each line. */
  lines: readonly (readonly [string, string, string, string])[];
  className?: string;
}

/** The US document's line items. The unit price is left out on a phone, for room. */
function DocItemsTable({ lines, className }: DocItemsTableProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_30px_76px] tabular-nums sm:grid-cols-[minmax(0,1fr)_36px_72px_80px]",
        className,
      )}
    >
      {[DOC_HEADERS, ...lines].flatMap((cells, rowIndex) => {
        return cells.map((cell, cellIndex) => {
          return (
            <span
              key={`${rowIndex}-${cellIndex}`}
              className={cn(
                "min-h-[28px] py-1",
                rowIndex === 0
                  ? "border-b-2 border-neutral-900 font-bold"
                  : "border-b border-neutral-200",
                cellIndex === 0 ? "text-left" : "text-right",
                cellIndex === UNIT_PRICE_COLUMN ? "hidden sm:block" : null,
                cell.startsWith("[") ? "text-neutral-400" : null,
              )}
            >
              {cell}
            </span>
          );
        });
      })}
    </div>
  );
}

/** Google's page behind a `/copy` link. */
function GoogleMakeCopyArt() {
  return (
    <div className={cn(CARD, "max-w-[460px] px-7 py-7 text-[14px]")}>
      <div className="text-[20px]">Copy document</div>
      <p className="mt-3 text-pretty leading-relaxed text-neutral-700">
        Would you like to make a copy of Invoice template (US)?
      </p>
      <div className="mt-6 flex justify-end">
        <span className="rounded-[4px] bg-[#1a73e8] px-5 py-2 font-medium text-white">
          Make a copy
        </span>
      </div>
    </div>
  );
}

/** A placeholder in the Google Doc being typed over. */
function GoogleDocBracketsArt() {
  return <BracketsArt client="Harbor & Pine LLC" town="[City, State ZIP]" />;
}

/** The US document's totals, filled in by hand. */
function GoogleDocTotalsArt() {
  return (
    <div className={cn(CARD, "max-w-[440px] px-5 py-6 text-[14px] sm:px-7")}>
      <DocItemsTable
        lines={[
          ["Brand identity, days", "4", "$450.00", "$1,800.00"],
          ["Printed business cards", "1", "$120.00", "$120.00"],
        ]}
      />
      <div className="ml-auto mt-4 flex w-[220px] max-w-full flex-col gap-1">
        <TotalLine label="Subtotal" value="$1,920.00" />
        <TotalLine label="Sales tax 5%" value="$96.00" />
        <TotalLine label="Total due (USD)" value="$2,016.00" isTotal />
      </div>
    </div>
  );
}

/** File › Download open in Google Docs, with PDF picked. */
function GoogleDownloadPdfArt() {
  return (
    <div className="flex w-full max-w-[480px] flex-col text-[13px] sm:flex-row sm:items-start">
      <div className={cn(CARD, "py-2 sm:w-[190px] sm:flex-none")}>
        {["Share", "Email"].map((item) => {
          return (
            <div key={item} className={MENU_ITEM}>
              {item}
            </div>
          );
        })}
        <div className={cn(MENU_ITEM, "bg-neutral-100")}>
          Download
          <ChevronRight
            aria-hidden="true"
            className="size-3.5 text-neutral-500"
            strokeWidth={2}
          />
        </div>
        <div className={MENU_ITEM}>Rename</div>
      </div>
      <div className={cn(CARD, "mt-2 py-2 sm:ml-1 sm:mt-[76px]")}>
        <div className={MENU_ITEM}>Microsoft Word (.docx)</div>
        <div className={cn(MENU_ITEM, "bg-neutral-100 font-semibold")}>
          PDF Document (.pdf)
        </div>
        <div className={MENU_ITEM}>Plain Text (.txt)</div>
      </div>
    </div>
  );
}

function GoogleDocsVsSheetsArt() {
  return (
    <StoryComparisonTable
      variant="peer"
      columns={[
        { title: "Google Docs template", subtitle: "A page you type into" },
        { title: "Google Sheets template", subtitle: "A sheet with formulas" },
      ]}
      rows={GOOGLE_DOCS_VS_SHEETS_ROWS}
    />
  );
}

const DOC_HEADERS = ["Description", "Qty", "Unit price", "Amount"] as const;

const UNIT_PRICE_COLUMN = 2;

const MENU_ITEM = "flex items-center justify-between px-4 py-1.5";

const GOOGLE_DOCS_VS_SHEETS_ROWS = [
  {
    feature: "Adds up the totals",
    first: "No, you do",
    second: "Yes, with formulas",
  },
  {
    feature: "Edit the layout",
    first: "Like any document",
    second: "Cell by cell",
  },
  {
    feature: "Next invoice",
    first: "File › Make a copy",
    second: "Duplicate the tab",
  },
  {
    feature: "Best for",
    first: "A one-off, typed by hand",
    second: "Several lines, every month",
  },
] as const;
