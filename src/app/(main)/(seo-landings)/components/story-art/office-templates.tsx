import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Folder,
} from "lucide-react";

import { TrackClick } from "@/components/track-click";
import { OFFICE_INVOICE_TEMPLATE_HREFS } from "@/lib/office-invoice-templates/office-invoice-template-variants";
import { cn } from "@/lib/utils";

import { StoryComparisonTable } from "./comparison-table";
import { CARD } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/invoice-template-excel` and `/invoice-template-word`: the
 * downloadable files themselves, drawn after what `src/lib/office-invoice-templates/`
 * builds, rather than the app.
 *
 * The amounts are the UK sheet filled in: 4 days × £450.00 and 1 × £120.00, both at 20%
 * VAT, so £1,920.00 net, £384.00 VAT and £2,304.00 due.
 */
export const OFFICE_TEMPLATES_STORY_ART = {
  steps: {
    "office-files-xlsx": OfficeFilesXlsxArt,
    "office-files-docx": OfficeFilesDocxArt,
    "excel-formulas": ExcelFormulasArt,
    "excel-copy-sheet": ExcelCopySheetArt,
    "word-brackets": WordBracketsArt,
    "word-totals": WordTotalsArt,
    "office-save-pdf": OfficeSavePdfArt,
  },
  heroScenes: {},
  heroFiles: {
    "excel-sheet": ExcelSheetHeroArt,
    "word-document": WordDocumentHeroArt,
  },
  features: {
    "excel-vs-online": ExcelVsOnlineArt,
    "word-vs-excel": WordVsExcelArt,
  },
} as const satisfies StoryArtModule;

/** The UK sheet open in a spreadsheet app, with the formula behind one total showing. */
function ExcelSheetHeroArt() {
  return (
    <div
      className={cn(
        CARD,
        "max-w-[880px] overflow-hidden text-[11px] sm:text-[13px]",
      )}
    >
      <div className="flex items-center gap-2 bg-[#107c41] px-4 py-2 text-white">
        <FileSpreadsheet className="size-4" strokeWidth={2} />
        <span className="truncate">invoice-template-uk.xlsx</span>
      </div>
      <div className="flex items-center gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-2">
        <span className="w-8 font-semibold italic text-neutral-500">fx</span>
        <span className="truncate font-mono text-[12px] text-neutral-900">
          =IF(OR(B15=&quot;&quot;,C15=&quot;&quot;),&quot;&quot;,ROUND(B15*C15,2)+E15)
        </span>
      </div>
      <div className="px-2 pb-4 pt-2 sm:px-3 md:px-5">
        <SheetGrid isHero />
      </div>
    </div>
  );
}

/** The UK Word file as a page, placeholders and all. */
function WordDocumentHeroArt() {
  return (
    <div
      className={cn(
        CARD,
        "max-w-[620px] px-6 py-7 text-[12px] leading-[1.5] md:px-12 md:py-11",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <b className="text-[26px] leading-none tracking-[-0.01em]">INVOICE</b>
        <div className="text-right text-neutral-600">
          Invoice no. [001]
          <br />
          Date of issue [DD/MM/YYYY]
          <br />
          Due date [DD/MM/YYYY]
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
            [VAT no., if VAT-registered]
          </div>
        </div>
        <div>
          <b>Bill to</b>
          <div className="text-neutral-600">
            [Client name]
            <br />
            [Street address]
          </div>
        </div>
      </div>
      <WordItemsTable className="mt-6" />
      <div className="ml-auto mt-4 flex w-[200px] flex-col gap-1">
        <TotalLine label="Net total" value="£" />
        <TotalLine label="VAT total" value="£" />
        <TotalLine label="Total due (GBP)" value="£" isTotal />
      </div>
      <div className="mt-5 text-neutral-600">
        <b className="text-neutral-900">Payment details</b>
        <br />
        [Sort code: 00-00-00] · [Account number]
      </div>
      <div className="mt-6 text-[10px] text-neutral-500">
        Made with easyinvoicepdf.com
      </div>
    </div>
  );
}

/** The two files of one format, UK and US, as they land in the Downloads folder. */
function OfficeFilesXlsxArt() {
  return <OfficeFiles format="xlsx" />;
}

function OfficeFilesDocxArt() {
  return <OfficeFiles format="docx" />;
}

interface OfficeFilesProps {
  format: "xlsx" | "docx";
}

function OfficeFiles({ format }: OfficeFilesProps) {
  const Icon = format === "xlsx" ? FileSpreadsheet : FileText;
  const kind = format === "xlsx" ? "Excel workbook" : "Word document";
  const slug =
    format === "xlsx" ? "invoice-template-excel" : "invoice-template-word";
  const files = [
    { href: OFFICE_INVOICE_TEMPLATE_HREFS[format].uk, paper: "A4" },
    { href: OFFICE_INVOICE_TEMPLATE_HREFS[format].us, paper: "Letter" },
  ];

  return (
    <div className={cn(CARD, "max-w-[520px] overflow-hidden text-[13px]")}>
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-2.5 font-semibold text-neutral-700">
        <Folder aria-hidden="true" className="size-4" strokeWidth={1.75} />
        Downloads
      </div>
      <div
        className={cn(
          FILE_ROW,
          "mx-4 border-b border-neutral-100 py-2 text-neutral-500",
        )}
      >
        <span>Name</span>
        <span className="hidden sm:block">Kind</span>
      </div>
      <ul className="py-1">
        {files.map((file) => {
          const name = file.href.split("/").at(-1) ?? file.href;

          return (
            <li key={file.href}>
              <TrackClick
                event="seo_landing_file_downloaded"
                data={{ slug, file: name }}
              >
                {/* a plain anchor: a static file, and `download` saves it instead of
                    opening it */}
                <a
                  href={file.href}
                  download
                  className={cn(
                    FILE_ROW,
                    "group px-4 py-2.5 transition-colors hover:bg-neutral-50",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-4 flex-none",
                        format === "xlsx" ? "text-[#107c41]" : "text-[#2b579a]",
                      )}
                      strokeWidth={1.75}
                    />
                    <span className="truncate group-hover:underline group-hover:underline-offset-4">
                      {name}
                    </span>
                  </span>
                  <span className="flex min-w-0 items-center justify-between gap-2 text-neutral-600">
                    <span className="truncate">
                      {kind}, {file.paper}
                    </span>
                    <Download
                      aria-hidden="true"
                      className="size-4 flex-none text-neutral-400 transition-colors group-hover:text-neutral-900"
                      strokeWidth={2}
                    />
                  </span>
                </a>
              </TrackClick>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Qty and price typed in; VAT and gross worked out on each line. */
function ExcelFormulasArt() {
  return (
    <div className={cn(CARD, "max-w-[560px] p-3 text-[12px] md:p-4")}>
      <SheetGrid />
    </div>
  );
}

/** The sheet's tabs, one per invoice, the newest a copy of the last. */
function ExcelCopySheetArt() {
  return (
    <div className={cn(CARD, "max-w-[520px] overflow-hidden text-[13px]")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1.5 px-5 py-5">
        <span className="text-neutral-500">Invoice no.</span>
        <span className="rounded-sm bg-yellow-100 px-2 text-right">002</span>
        <span className="text-neutral-500">Date of issue</span>
        <span className="rounded-sm bg-yellow-100 px-2 text-right">
          07/12/2026
        </span>
        <span className="text-neutral-500">Bill to</span>
        <span className="text-right">Thornbury &amp; Co Ltd</span>
      </div>
      <div className="flex items-end gap-1 border-t border-neutral-200 bg-neutral-50 px-3 pt-1.5">
        {["Invoice 001", "Invoice 002"].map((tab, index) => {
          const isActive = index === 1;

          return (
            <span
              key={tab}
              className={cn(
                "rounded-t-md px-3 py-1.5",
                isActive
                  ? "bg-white font-semibold text-[#107c41] shadow-[inset_0_-2px_0_#107c41]"
                  : "text-neutral-600",
              )}
            >
              {tab}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function WordBracketsArt() {
  return <BracketsArt client="Thornbury & Co Ltd" town="[Town and postcode]" />;
}

interface BracketsArtProps {
  /** The client's name, typed over its placeholder. */
  client: string;
  /** The placeholder of the address's last line, as the UK or US file words it. */
  town: string;
}

/** A placeholder in the document being typed over. */
export function BracketsArt({ client, town }: BracketsArtProps) {
  return (
    <div
      className={cn(CARD, "max-w-[460px] px-7 py-6 text-[14px] leading-[1.6]")}
    >
      <b>Bill to</b>
      <div>
        {client}
        <span
          aria-hidden="true"
          className="ml-px inline-block h-[15px] w-px translate-y-[2px] bg-neutral-900"
        />
      </div>
      <div className="text-neutral-400">[Street address]</div>
      <div className="text-neutral-400">{town}</div>
    </div>
  );
}

/** The Word file's totals, filled in by hand. */
function WordTotalsArt() {
  return (
    <div className={cn(CARD, "max-w-[440px] px-7 py-6 text-[14px]")}>
      <WordItemsTable isFilled />
      <div className="ml-auto mt-4 flex w-[220px] max-w-full flex-col gap-1">
        <TotalLine label="Net total" value="£1,920.00" />
        <TotalLine label="VAT total" value="£384.00" />
        <TotalLine label="Total due (GBP)" value="£2,304.00" isTotal />
      </div>
    </div>
  );
}

/** The save dialog with PDF picked, as Excel and Word both show it. */
function OfficeSavePdfArt() {
  return (
    <div className={cn(CARD, "max-w-[440px] p-5 text-[13px]")}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3">
        <span className="text-right text-neutral-600">Save As:</span>
        <span className="truncate rounded-md border border-neutral-300 px-2.5 py-1.5">
          invoice-002.pdf
        </span>
        <span className="text-right text-neutral-600">File Format:</span>
        <span className="flex items-center justify-between rounded-md border border-neutral-300 px-2.5 py-1.5">
          PDF
          <ChevronDown className="size-3.5 text-neutral-400" strokeWidth={2} />
        </span>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <span className="rounded-md border border-neutral-300 px-3.5 py-1.5">
          Cancel
        </span>
        <span className="rounded-md bg-[#0a66d8] px-3.5 py-1.5 font-medium text-white">
          Save
        </span>
      </div>
    </div>
  );
}

function ExcelVsOnlineArt() {
  return (
    <StoryComparisonTable
      variant="lifted"
      columns={[
        { title: "Excel template", subtitle: "A file you keep" },
        {
          title: "EasyInvoicePDF",
          subtitle: "Invoice generator in your browser",
        },
      ]}
      rows={EXCEL_VS_ONLINE_ROWS}
      files={[
        { label: "UK .xlsx", href: OFFICE_INVOICE_TEMPLATE_HREFS.xlsx.uk },
        { label: "US .xlsx", href: OFFICE_INVOICE_TEMPLATE_HREFS.xlsx.us },
      ]}
      cta={{
        href: "/",
        label: "Fill it in online",
        slug: "invoice-template-excel",
      }}
    />
  );
}

function WordVsExcelArt() {
  return (
    <StoryComparisonTable
      variant="peer"
      columns={[
        { title: "Word template", subtitle: ".docx" },
        { title: "Excel template", subtitle: ".xlsx" },
      ]}
      rows={WORD_VS_EXCEL_ROWS}
    />
  );
}

interface SheetGridProps {
  /** The hero's wider grid, with column letters, row numbers and the totals. */
  isHero?: boolean;
}

/** The line items of the UK sheet; the hero adds the sheet's chrome and totals. */
function SheetGrid({ isHero = false }: SheetGridProps) {
  return (
    <div className="tabular-nums">
      <div
        className={cn(
          "grid gap-x-0 text-right",
          isHero
            ? "grid-cols-[minmax(0,2fr)_minmax(0,0.5fr)_minmax(0,1fr)_minmax(0,1.1fr)] sm:grid-cols-[28px_minmax(0,2.6fr)_minmax(0,0.6fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)]"
            : "grid-cols-[minmax(0,1.6fr)_minmax(0,0.5fr)_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,0.5fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)]",
        )}
      >
        {isHero ? <span className={ROW_NUMBER}>14</span> : null}
        {SHEET_HEADERS.map((header) => {
          return (
            <b
              key={header.label}
              className={cn(
                "border-b-2 border-neutral-900 px-1.5 py-1.5 sm:px-2",
                header.label === "Description" ? "text-left" : null,
                header.isWide ? "hidden sm:block" : null,
              )}
            >
              {header.label}
            </b>
          );
        })}
        {SHEET_LINES.map((line, index) => {
          return (
            <SheetLine
              key={line.description}
              line={line}
              row={15 + index}
              isHero={isHero}
            />
          );
        })}
        {isHero ? (
          <>
            <span className={ROW_NUMBER}>17</span>
            <span className={cn(CELL, "text-left text-neutral-400")}>…</span>
            <span className="col-span-3 sm:col-span-5" />
            {SHEET_TOTALS.map((total, index) => {
              return (
                <SheetTotal key={total.label} total={total} row={28 + index} />
              );
            })}
          </>
        ) : null}
      </div>
    </div>
  );
}

interface SheetLineProps {
  line: (typeof SHEET_LINES)[number];
  row: number;
  isHero: boolean;
}

function SheetLine({ line, row, isHero }: SheetLineProps) {
  return (
    <>
      {isHero ? <span className={ROW_NUMBER}>{row}</span> : null}
      <span className={cn(INPUT_CELL, "truncate text-left")}>
        {line.description}
      </span>
      <span className={INPUT_CELL}>{line.qty}</span>
      <span className={INPUT_CELL}>{line.price}</span>
      <span className={cn(INPUT_CELL, "hidden sm:block")}>{line.rate}</span>
      <span className={cn(CELL, "hidden sm:block")}>{line.vat}</span>
      <span
        className={cn(
          CELL,
          "whitespace-nowrap",
          isHero && row === 15 ? "shadow-[inset_0_0_0_2px_#107c41]" : null,
        )}
      >
        {line.gross}
      </span>
    </>
  );
}

interface SheetTotalProps {
  total: (typeof SHEET_TOTALS)[number];
  row: number;
}

function SheetTotal({ total, row }: SheetTotalProps) {
  const border = total.isTotal ? "border-t border-neutral-900 font-bold" : null;

  return (
    <>
      <span className={ROW_NUMBER}>{row}</span>
      <span className="sm:col-span-3" />
      <span className={cn(CELL, "col-span-2 whitespace-nowrap", border)}>
        {total.label}
      </span>
      <span className={cn(CELL, "whitespace-nowrap", border)}>
        {total.value}
      </span>
    </>
  );
}

interface WordItemsTableProps {
  /** Shows the two lines typed in, instead of the blank template. */
  isFilled?: boolean;
  className?: string;
}

function WordItemsTable({ isFilled = false, className }: WordItemsTableProps) {
  const rows = isFilled
    ? SHEET_LINES.map((line) => {
        return [line.description, line.qty, line.net];
      })
    : [
        ["[What you did]", "", ""],
        ["", "", ""],
      ];

  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_30px_76px] tabular-nums sm:grid-cols-[minmax(0,1fr)_48px_88px]",
        className,
      )}
    >
      {["Description", "Qty", "Amount"].map((header) => {
        return (
          <b
            key={header}
            className={cn(
              "border-b-2 border-neutral-900 py-1",
              header === "Description" ? "text-left" : "text-right",
            )}
          >
            {header}
          </b>
        );
      })}
      {rows.flatMap((cells, rowIndex) => {
        return cells.map((cell, cellIndex) => {
          return (
            <span
              key={`${rowIndex}-${cellIndex}`}
              className={cn(
                "min-h-[28px] border-b border-neutral-200 py-1",
                cellIndex === 0 ? "text-left" : "text-right",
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

interface TotalLineProps {
  label: string;
  value: string;
  isTotal?: boolean;
}

export function TotalLine({ label, value, isTotal = false }: TotalLineProps) {
  return (
    <div
      className={cn(
        "flex justify-between gap-4 tabular-nums",
        isTotal ? "border-t border-neutral-900 pt-1 font-bold" : null,
      )}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** A yellow input cell, as the sheet marks the cells to type into. */
const INPUT_CELL =
  "whitespace-nowrap bg-yellow-100 px-1.5 py-1.5 shadow-[inset_0_0_0_1px_#e5e5e5] sm:px-2";

/**
 * The Downloads window's two columns, shared by its header and its file rows. On a phone
 * the kind sits under the name, so neither is cut to an ellipsis that hides UK or US.
 */
const FILE_ROW =
  "grid grid-cols-1 gap-y-0.5 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] sm:gap-x-4";

/** A plain cell of the drawn sheet. */
const CELL = "px-1.5 py-1.5 sm:px-2";

/** The row numbers down the sheet's left edge, left out on a phone for room. */
const ROW_NUMBER =
  "hidden bg-neutral-100 py-1.5 pr-1.5 text-[11px] text-neutral-500 sm:block";

const SHEET_HEADERS = [
  { label: "Description", isWide: false },
  { label: "Qty", isWide: false },
  { label: "Net price", isWide: false },
  { label: "VAT %", isWide: true },
  { label: "VAT", isWide: true },
  { label: "Gross", isWide: false },
] as const;

const SHEET_LINES = [
  {
    description: "Brand identity, days",
    qty: "4",
    price: "£450.00",
    rate: "20%",
    net: "£1,800.00",
    vat: "£360.00",
    gross: "£2,160.00",
  },
  {
    description: "Printed business cards",
    qty: "1",
    price: "£120.00",
    rate: "20%",
    net: "£120.00",
    vat: "£24.00",
    gross: "£144.00",
  },
] as const;

const SHEET_TOTALS = [
  { label: "Net total", value: "£1,920.00", isTotal: false },
  { label: "VAT total", value: "£384.00", isTotal: false },
  { label: "Total due (GBP)", value: "£2,304.00", isTotal: true },
] as const;

const EXCEL_VS_ONLINE_ROWS = [
  {
    feature: "Adds up tax and totals",
    first: "Yes, with formulas",
    second: "Yes, as you type",
    better: "both",
  },
  {
    feature: "What the client gets",
    first: "The PDF you save from it",
    second: "A PDF, ready to send",
    better: "second",
  },
  {
    feature: "Change the layout",
    first: "Any way you like",
    second: "Two templates, any label renamed",
    better: "first",
  },
  {
    feature: "Languages",
    first: "English",
    second: "13, total in words too",
    better: "second",
  },
  {
    feature: "Your details next month",
    first: "Copy the sheet",
    second: "Saved in your browser",
    better: "second",
  },
  {
    feature: "Needs",
    first: "A spreadsheet app",
    second: "A browser",
    better: "second",
  },
] as const;

const WORD_VS_EXCEL_ROWS = [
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
    feature: "Opens in",
    first: "Word, Google Docs, Pages",
    second: "Excel, Google Sheets, Numbers",
  },
  {
    feature: "Best for",
    first: "A one-off, typed by hand",
    second: "Several lines, every month",
  },
] as const;
