import { Check } from "lucide-react";
import Link from "next/link";

import { GITHUB_URL } from "@/config";
import { cn } from "@/lib/utils";

import { DiffScene, DiffSceneLine, DiffSceneResult } from "./motion/diff-scene";
import { type TerminalLine, TypedTerminal } from "./motion/typed-terminal";
import { NO_LOGIN_STORY_ART } from "./no-login";
import { CARD, PDF_CELL } from "./shared";
import type { StoryArtModule } from "./story-art-module";

/**
 * The drawings of `/open-source-invoice-generator`.
 *
 * The code on them is excerpted from the repository itself (the invoice schema, the PDF
 * translations, a template and the README's setup steps), shortened with `…` but never
 * made up, since the point of the page is that a reader can go and check.
 */
export const OPEN_SOURCE_STORY_ART = {
  steps: {
    "open-source-code": ReadTheCodeArt,
    "open-source-template": ChangeTheTemplateArt,
    "open-source-self-host": SelfHostArt,
    "open-source-privacy": PrivacyFactsArt,
  },
  heroScenes: {
    "open-source-repo": RepoHeroScene,
  },
  features: {
    "open-source-comparison": ComparisonArt,
  },
} as const satisfies StoryArtModule;

/** The no-login page's form and PDF, the same app on either page. */
const InvoiceFormHeroScene = NO_LOGIN_STORY_ART.heroScenes["invoice-form"];

/**
 * The app as every page draws it, with the repository's card floating over a corner
 * of the window: the same generator, and the code it runs. On a phone the card drops
 * away, as there is no corner left to float it over.
 */
function RepoHeroScene() {
  return (
    <>
      <InvoiceFormHeroScene />

      {/* positioned against the hero's figure, so it overhangs the app window; on the
        left, as the scene's toast takes the bottom-right corner */}
      <div className="absolute bottom-7 left-7 hidden w-[320px] overflow-hidden rounded-xl bg-neutral-900 text-neutral-200 shadow-[0_20px_40px_-16px_rgba(0,0,0,.45)] md:block">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-800 px-3.5 py-2.5 text-xs">
          <span className="font-mono text-white">VladSez/easy-invoice-pdf</span>
          <span className="rounded-md border border-neutral-700 px-1.5 text-neutral-300">
            AGPL-3.0
          </span>
        </div>
        <TypedTerminal
          lines={toTerminalLines(HERO_TERMINAL_LINES)}
          className={cn(CODE, "px-3.5 py-3 text-[11.5px]")}
        />
      </div>
    </>
  );
}

/** The schema every invoice is checked against, above the template line it ends in. */
function ReadTheCodeArt() {
  return (
    <div
      className={cn(CARD, "max-w-[460px] overflow-hidden")}
      aria-hidden="true"
    >
      <div className="flex border-b border-neutral-200/80 text-xs">
        <span className="border-b-2 border-neutral-900 px-3.5 py-[9px] font-mono font-medium">
          schema/index.ts
        </span>
        <span className="truncate px-3.5 py-[9px] font-mono text-neutral-500">
          invoice-payment-totals.tsx
        </span>
      </div>
      <CodeBlock
        lines={SCHEMA_EXCERPT_LINES}
        className="px-4 py-3.5 text-[12px] text-neutral-800"
      />
      <div className="border-t border-dashed border-neutral-200" />
      <CodeBlock
        lines={TEMPLATE_EXCERPT_LINES}
        className="px-4 py-3 text-[12px] text-neutral-800"
      />
    </div>
  );
}

/** A one-line change to a column's heading, and the PDF table it renames. */
function ChangeTheTemplateArt() {
  return (
    // the diff applies itself once on screen, and the PDF's heading follows
    <DiffScene className="flex w-full flex-wrap items-center gap-4">
      <div className={cn(CARD, "min-w-0 flex-[1_1_100%] overflow-hidden")}>
        <div className="truncate border-b border-neutral-200/80 px-3.5 py-[9px] font-mono text-xs text-neutral-600">
          pdf-translations.ts
        </div>
        <pre className={cn(CODE, "py-2.5 text-xs")}>
          {TRANSLATION_DIFF_LINES.map((line) => {
            return (
              <DiffSceneLine key={line.text} kind={line.kind}>
                {line.text}
              </DiffSceneLine>
            );
          })}
        </pre>
      </div>

      <div className="min-w-0 flex-[1_1_220px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]">
        <table className="w-full border-collapse text-[8px]">
          <thead>
            <tr className="text-center font-bold">
              <th className={PDF_CELL}>No</th>
              <DiffSceneResult
                className={PDF_CELL}
                before="Name of goods/service"
                after="Description"
              />
              <th className={PDF_CELL}>Qty</th>
              <th className={PDF_CELL}>Net price</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={PDF_CELL}>1.</td>
              <td className={PDF_CELL}>Website design</td>
              <td className={cn(PDF_CELL, "text-right")}>1</td>
              <td className={cn(PDF_CELL, "text-right")}>2,400.00</td>
            </tr>
            <tr>
              <td colSpan={4} className={cn(PDF_CELL, "text-right")}>
                SUM: <b>2,400.00</b>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </DiffScene>
  );
}

/** The README's setup, run in a terminal on your own machine. */
function SelfHostArt() {
  return (
    <div
      className="my-2 w-full max-w-[460px] overflow-hidden rounded-xl bg-neutral-900 text-neutral-200 shadow-[0_24px_48px_-24px_rgba(0,0,0,.45)] md:my-4"
      aria-hidden="true"
    >
      <div className="flex h-[34px] items-center gap-[7px] border-b border-neutral-800 px-3">
        <span className="size-2.5 rounded-full bg-neutral-700" />
        <span className="size-2.5 rounded-full bg-neutral-700" />
        <span className="size-2.5 rounded-full bg-neutral-700" />
        <span className="ml-2 font-mono text-[11px] text-neutral-400">
          ~/easy-invoice-pdf
        </span>
      </div>
      <TypedTerminal
        lines={toTerminalLines(SELF_HOST_TERMINAL_LINES)}
        className={cn(CODE, "p-4")}
      />
      <div className="flex flex-wrap gap-1.5 px-4 pb-4">
        {SELF_HOST_PILLS.map((pill) => {
          return (
            <span
              key={pill}
              className="rounded-full border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300"
            >
              {pill}
            </span>
          );
        })}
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
              {fact.label === "License" ? (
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

/**
 * The comparison with closed invoicing tools, as a real table: it is the content of the
 * section, not a picture of it. Three narrow columns fit a phone without scrolling.
 */
function ComparisonArt() {
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-neutral-200/80">
      <table className="w-full border-collapse text-left text-[13px] md:text-sm">
        <thead className="bg-neutral-50">
          <tr>
            <th
              scope="col"
              className="w-[38%] border-b border-neutral-200/80 p-3 md:px-[18px] md:py-3.5"
            >
              <span className="sr-only">Feature</span>
            </th>
            <th
              scope="col"
              className="border-b border-neutral-200/80 p-3 font-semibold md:px-[18px] md:py-3.5"
            >
              EasyInvoicePDF
            </th>
            <th
              scope="col"
              className="border-b border-neutral-200/80 p-3 font-semibold text-neutral-600 md:px-[18px] md:py-3.5"
            >
              Closed invoicing tools
            </th>
          </tr>
        </thead>
        <tbody>
          {COMPARISON_ROWS.map((row) => {
            return (
              <tr
                key={row.feature}
                className="border-b border-neutral-200/80 last:border-b-0"
              >
                <th
                  scope="row"
                  className="p-3 font-normal text-neutral-600 md:px-[18px] md:py-3.5"
                >
                  {row.feature}
                </th>
                <td className="p-3 font-semibold md:px-[18px] md:py-3.5">
                  <span className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 size-[15px] flex-none text-emerald-600"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    {row.thisTool}
                  </span>
                </td>
                <td className="p-3 text-neutral-600 md:px-[18px] md:py-3.5">
                  {row.other}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface CodeBlockProps {
  lines: readonly CodeLine[];
  className?: string;
}

/** Lines of code or a terminal session, with a few tokens tinted. */
function CodeBlock({ lines, className }: CodeBlockProps) {
  return (
    <pre className={cn(CODE, className)}>
      {lines.map((line, lineIndex) => {
        return (
          // lines can repeat, and the list never reorders
          <span key={lineIndex} className="block">
            {line.map((segment, segmentIndex) => {
              return typeof segment === "string" ? (
                segment
              ) : (
                <span key={segmentIndex} className={TOKEN_CLASS[segment.token]}>
                  {segment.text}
                </span>
              );
            })}
          </span>
        );
      })}
    </pre>
  );
}

/** A block of code: monospace, unwrapped, and scrolled sideways inside its card if long. */
const CODE =
  "m-0 overflow-x-auto whitespace-pre font-mono text-[12.5px] leading-[1.7]";

const TOKEN_CLASS = {
  prompt: "text-emerald-400",
  output: "text-neutral-400",
  keyword: "text-violet-600",
  string: "text-emerald-700",
  tag: "text-amber-700",
  elided: "text-neutral-400",
} as const;

const PROMPT = { token: "prompt", text: "$ " } as const satisfies CodeToken;

const HERO_TERMINAL_LINES = [
  [PROMPT, "git clone …/easy-invoice-pdf"],
  [PROMPT, "pnpm install"],
  [PROMPT, "pnpm dev"],
  [{ token: "output", text: "  ready on localhost:3000" }],
] as const satisfies readonly CodeLine[];

/** The start of `invoiceItemSchema` in `src/app/schema/index.ts`. */
const SCHEMA_EXCERPT_LINES = [
  [{ token: "keyword", text: "export const" }, " invoiceItemSchema = z"],
  ["  .object({"],
  ["    name: z"],
  ["      .string()"],
  ["      .max("],
  ["        500,"],
  [
    "        ",
    { token: "string", text: '"Item name must not exceed 500 characters"' },
    ",",
  ],
  ["      )"],
  ["      .trim()"],
  ["      .optional(),"],
  [{ token: "elided", text: "    …" }],
] as const satisfies readonly CodeLine[];

/** The "To pay" line of the default template's `invoice-payment-totals.tsx`. */
const TEMPLATE_EXCERPT_LINES = [
  [
    "<",
    { token: "tag", text: "Text" },
    " style={[styles.subheader, styles.fontBold]}>",
  ],
  ["  {t.paymentTotals.toPay}: {formattedInvoiceTotal} {currency}"],
  ["</", { token: "tag", text: "Text" }, ">"],
] as const satisfies readonly CodeLine[];

/** The English PDF catalog in `pdf-translations.ts`, with one heading renamed. */
const TRANSLATION_DIFF_LINES: readonly DiffLineData[] = [
  { text: '  no: "No",' },
  {
    text: '- nameOfGoodsService: withBreaks("Name of goods/ser|vice"),',
    kind: "removed",
  },
  { text: '+ nameOfGoodsService: "Description",', kind: "added" },
  { text: '  typeOfGTU: "Type of GTU",' },
];

/** The README's "Run it locally" steps, with a production build at the end. */
const SELF_HOST_TERMINAL_LINES = [
  [PROMPT, "git clone https://github.com/VladSez/easy-invoice-pdf"],
  [PROMPT, "pnpm install"],
  [PROMPT, "cp .env.example .env.local"],
  [PROMPT, "pnpm build && pnpm start"],
  [{ token: "output", text: "  ▲ Next.js · ready on http://localhost:3000" }],
] as const satisfies readonly CodeLine[];

const SELF_HOST_PILLS = [
  "Your server",
  "Your network",
  "Your defaults",
] as const;

const PRIVACY_FACTS = [
  { label: "Invoice data uploaded", value: "None" },
  { label: "Where the PDF is made", value: "In your browser" },
  { label: "Ads", value: "None" },
  { label: "Account required", value: "No" },
  { label: "License", value: "AGPL-3.0 on GitHub" },
] as const;

const COMPARISON_ROWS = [
  { feature: "Source code public", thisTool: "Yes, AGPL-3.0", other: "No" },
  { feature: "Host it yourself", thisTool: "Yes", other: "No" },
  {
    feature: "PDF built on your device",
    thisTool: "Yes",
    other: "Usually server-side",
  },
  { feature: "Works without an account", thisTool: "Yes", other: "No" },
  {
    feature: "Still works if the company folds",
    thisTool: "Your copy builds",
    other: "No",
  },
  { feature: "Price", thisTool: "Free", other: "Paid plans" },
] as const;

/** A terminal session's lines with their tints resolved, for `TypedTerminal`. */
function toTerminalLines(lines: readonly CodeLine[]): TerminalLine[] {
  return lines.map(([first, ...rest]) => {
    const isCommand = typeof first !== "string" && first.token === "prompt";

    const segments = (isCommand ? rest : [first, ...rest]).map((segment) => {
      return typeof segment === "string"
        ? { text: segment }
        : { text: segment.text, className: TOKEN_CLASS[segment.token] };
    });

    return isCommand
      ? {
          prompt: first.text,
          promptClassName: TOKEN_CLASS.prompt,
          segments,
        }
      : { segments };
  });
}

/** A tinted run of code. */
interface CodeToken {
  token: keyof typeof TOKEN_CLASS;
  text: string;
}

/** One line of code: plain strings and tinted tokens, in order. */
type CodeLine = readonly (string | CodeToken)[];

/** One line of the drawn diff. */
interface DiffLineData {
  text: string;
  /** Tints the line red or green; a context line stays plain. */
  kind?: "added" | "removed";
}
