import { ArrowRight, Check, Download, Minus } from "lucide-react";
import Link from "next/link";

import { seoCtaClickEvent } from "@/app/(main)/(seo-landings)/components/seo-cta-click-event";
import { TrackClick } from "@/components/track-click";
import { cn } from "@/lib/utils";

import type { SeoLandingSlug } from "../../seo-landing-definitions";

interface StoryComparisonTableProps {
  /** The two compared columns, this page's first. */
  columns: readonly [ComparisonColumn, ComparisonColumn];
  rows: readonly ComparisonRow[];
  /**
   * `versus` sets this page's answer against an alternative: its column turns dark, a
   * check marks the better answer on each row, and the column ends in a link to the app.
   * `peer` compares two equals (a proforma and a tax invoice), with neither side marked.
   * `lifted` sets the second column on the same near-black panel, marks the better
   * answer on each row (both, when they tie) and ends each column in its own way in: the
   * files under the first, the app under the second. For a page that offers a download and the app
   * side by side.
   */
  variant: "versus" | "peer" | "lifted";
  /**
   * Where the app button under the dark column goes, and which landing its click and
   * any file download are counted for.
   */
  cta?: { href: string; label: string; slug: SeoLandingSlug };
  /** `lifted` only: the downloads under the first column. */
  files?: readonly ComparisonFile[];
}

/**
 * A two-way comparison for a story landing's own section.
 *
 * It is a table to assistive tech (ARIA table roles on a grid), so each answer is read
 * with its row and column. On a phone the row's label moves into each cell as a caption,
 * which keeps both columns side by side at 375px without scrolling sideways.
 *
 * In `versus` the page's column is one near-black panel drawn behind the grid, running
 * a little past the grey panel at both ends, in the same black as the CTA band after the
 * steps. A row the alternative wins is marked on its side, not hidden: owning that row
 * is what makes the others believable.
 */
export function StoryComparisonTable({
  columns,
  rows,
  variant,
  cta,
  files,
}: StoryComparisonTableProps) {
  const isVersus = variant === "versus";
  const isLifted = variant === "lifted";
  const isPeer = variant === "peer";

  return (
    <div className={cn("relative", isVersus || isLifted ? "my-3" : null)}>
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-[20px] bg-stone-100"
      />
      {isVersus ? (
        <div
          aria-hidden="true"
          className="absolute -inset-y-3 left-1.5 w-[calc(50%-6px)] rounded-[18px] bg-neutral-950 shadow-[0_28px_56px_-24px_rgba(0,0,0,.45)] md:left-[calc(8px_+_(100%_-_16px)_*_0.34)] md:w-[calc((100%_-_16px)_*_0.33)]"
        />
      ) : null}
      {isLifted ? (
        <div
          aria-hidden="true"
          className="absolute -inset-y-3 right-1.5 w-[calc(50%-6px)] rounded-[18px] bg-neutral-950 shadow-[0_28px_56px_-24px_rgba(0,0,0,.45)] md:right-2 md:w-[calc((100%_-_16px)_*_0.33)]"
        />
      ) : null}

      <div
        role="table"
        aria-label={`${columns[0].title} compared with ${columns[1].title}`}
        className="relative p-1.5 md:p-2"
      >
        <div role="row" className={ROW}>
          <span role="columnheader" className="sr-only md:not-sr-only">
            <span className="sr-only">Compared on</span>
          </span>
          <ColumnHeader column={columns[0]} isDark={isVersus} />
          <ColumnHeader
            column={columns[1]}
            isDark={isLifted}
            isMuted={isVersus}
          />
        </div>

        {rows.map((row) => {
          return (
            <div key={row.feature} role="row" className={cn(ROW, "group")}>
              <span
                role="rowheader"
                className={cn(
                  CELL,
                  // a caption in each cell says it on a phone, so the header is only read there
                  "sr-only rounded-l-[10px] border-t border-stone-200 text-stone-700 md:not-sr-only md:px-4",
                )}
              >
                {row.feature}
              </span>
              <AnswerCell
                feature={row.feature}
                answer={row.first}
                mark={isPeer ? null : markFor({ row, side: "first" })}
                tone={isVersus ? "dark" : "plain"}
              />
              <AnswerCell
                feature={row.feature}
                answer={row.second}
                mark={isPeer ? null : markFor({ row, side: "second" })}
                tone={isVersus ? "muted" : isLifted ? "dark" : "plain"}
                isLastColumn
              />
            </div>
          );
        })}

        {isVersus && cta ? (
          // the column's own way into the app, under the answers it just gave
          <div className={ROW}>
            <span className="hidden md:block" />
            <div className="px-2 pb-1.5 pt-3.5 md:px-7">
              <TrackClick
                {...seoCtaClickEvent({ slug: cta.slug, position: "table" })}
              >
                <Link
                  href={cta.href}
                  // full width of the half column on a phone, where the arrow would wrap the label
                  className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] bg-white px-3 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-neutral-200 md:inline-flex md:w-auto md:px-3.5 md:text-[13.5px]"
                >
                  {cta.label}
                  <ArrowRight
                    className="hidden size-3.5 md:block"
                    strokeWidth={2.4}
                  />
                </Link>
              </TrackClick>
            </div>
          </div>
        ) : null}

        {isLifted && cta ? (
          // each column's own way in, under the answers it just gave
          <div className={ROW}>
            <span className="hidden md:block" />
            <div className="flex flex-col gap-2 px-2 pb-2 pt-3.5 md:flex-row md:flex-wrap md:px-7">
              {files?.map((file) => {
                return (
                  <TrackClick
                    key={file.href}
                    event="seo_landing_file_downloaded"
                    data={{
                      slug: cta.slug,
                      file: file.href.split("/").at(-1) ?? file.href,
                    }}
                  >
                    <a
                      href={file.href}
                      download
                      className="flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border border-stone-300 bg-white px-3 text-[13px] font-semibold text-neutral-950 transition-colors hover:border-stone-400 hover:bg-stone-50 md:px-3.5 md:text-[13.5px]"
                    >
                      <Download
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={2.4}
                      />
                      {file.label}
                    </a>
                  </TrackClick>
                );
              })}
            </div>
            <div className="px-2 pb-2 pt-3.5 md:px-7">
              <TrackClick
                {...seoCtaClickEvent({ slug: cta.slug, position: "table" })}
              >
                <Link
                  href={cta.href}
                  className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] bg-white px-3 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-neutral-200 md:inline-flex md:w-auto md:px-3.5 md:text-[13.5px]"
                >
                  {cta.label}
                  <ArrowRight
                    className="hidden size-3.5 md:block"
                    strokeWidth={2.4}
                  />
                </Link>
              </TrackClick>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface ColumnHeaderProps {
  column: ComparisonColumn;
  /** White on the dark column. */
  isDark?: boolean;
  /** Greyed, for the alternative. */
  isMuted?: boolean;
}

function ColumnHeader({ column, isDark, isMuted }: ColumnHeaderProps) {
  return (
    <span
      role="columnheader"
      className="flex flex-col gap-0.5 px-3.5 pb-3 pt-4 text-left md:px-7 md:pb-4 md:pt-[22px]"
    >
      <span
        className={cn(
          "text-[15px] font-bold md:text-base",
          isDark ? "text-white" : isMuted ? "text-stone-700" : null,
        )}
      >
        {column.title}
      </span>
      {column.subtitle ? (
        <span
          className={cn(
            "text-xs md:text-[12.5px]",
            isDark ? "text-neutral-400" : "text-stone-600",
          )}
        >
          {column.subtitle}
        </span>
      ) : null}
    </span>
  );
}

interface AnswerCellProps {
  /** The row's label, shown above the answer on a phone. */
  feature: string;
  answer: string;
  /** Whether this side is the better one on the row; `null` marks nothing. */
  mark: "better" | "worse" | null;
  /** `dark` on the near-black column, `muted` for the alternative, `plain` for peers. */
  tone: "dark" | "muted" | "plain";
  /** Rounds the row's hover tint at the table's right edge. */
  isLastColumn?: boolean;
}

function AnswerCell({
  feature,
  answer,
  mark,
  tone,
  isLastColumn,
}: AnswerCellProps) {
  return (
    <span
      role="cell"
      className={cn(
        CELL,
        "flex flex-col gap-1 border-t md:px-7",
        tone === "dark"
          ? "border-white/10 font-semibold text-white group-hover:bg-white/5"
          : "border-stone-200 group-hover:bg-stone-200/50",
        tone === "muted" ? "text-stone-600" : null,
        isLastColumn ? "md:rounded-r-[10px]" : null,
      )}
    >
      {/* the rowheader is read already; this only stands in for it on a phone */}
      <span
        aria-hidden="true"
        className={cn(
          "text-xs font-normal md:hidden",
          tone === "dark" ? "text-neutral-400" : "text-stone-600",
        )}
      >
        {feature}
      </span>
      <span className="flex items-start gap-2 md:items-center md:gap-2.5">
        {mark === "better" ? (
          <span
            aria-hidden="true"
            className={cn(
              "mt-px flex size-[18px] flex-none items-center justify-center rounded-full md:mt-0 md:size-5",
              tone === "dark" ? "bg-green-500" : "bg-green-600",
            )}
          >
            <Check
              className="size-3 text-white md:size-[13px]"
              strokeWidth={3.5}
            />
          </span>
        ) : mark === "worse" && tone === "dark" ? (
          // the page's own loss is marked too, so its column never looks unanswered
          <Minus
            aria-hidden="true"
            className="mt-px size-[18px] flex-none text-neutral-500 md:mt-0 md:size-5"
            strokeWidth={2.8}
          />
        ) : null}
        {mark === "better" ? <span className="sr-only">Better: </span> : null}
        {answer}
      </span>
    </span>
  );
}

interface MarkForArgs {
  row: ComparisonRow;
  side: "first" | "second";
}

/** How a side's answer is marked: better, worse, or not at all when neither wins. */
function markFor({ row, side }: MarkForArgs) {
  if (!row.better) {
    return null;
  }

  return row.better === side || row.better === "both" ? "better" : "worse";
}

/** A file offered under the first column of the `lifted` variant. */
interface ComparisonFile {
  /** Short, to fit half the table's width on a phone: `UK .xlsx`. */
  label: string;
  href: `/${string}`;
}

/** One column of the table. */
interface ComparisonColumn {
  title: string;
  /** A line under the title saying what kind of thing it is. */
  subtitle?: string;
}

/** One compared row. */
interface ComparisonRow {
  feature: string;
  first: string;
  second: string;
  /** Which answer is better for the reader: `both` when they tie. Leave it out when neither is. */
  better?: "first" | "second" | "both";
}

/** Two answers side by side on a phone; the label column joins them from `md` up. */
const ROW =
  "grid grid-cols-2 md:grid-cols-[minmax(0,34%)_minmax(0,33%)_minmax(0,33%)]";

const CELL = "px-3.5 py-3 text-[14.5px] md:py-4 md:text-[15px]";
