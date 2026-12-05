import { ArrowUpRight, Info, Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Footer } from "@/app/(components)/footer";
import { Header } from "@/app/(components)/header";
import { seoCtaClickEvent } from "@/app/(main)/(seo-landings)/components/seo-cta-click-event";
import { TrackClick } from "@/components/track-click";
import { FOUNDER_AVATAR_URL } from "@/config";
import { cn } from "@/lib/utils";

import {
  CHECKED_ON,
  COMPARED_TOOLS,
  FINDINGS,
  getComparedTool,
  getTableOrder,
  HOW_TO_CHOOSE,
  LEFT_OUT,
  METHOD,
  OPEN_SOURCE_INVOICING_AUTHOR,
  OPEN_SOURCE_INVOICING_DEK,
  OPEN_SOURCE_INVOICING_FAQ,
  OPEN_SOURCE_INVOICING_HEADLINE,
  OPEN_SOURCE_INVOICING_RELATED,
  OPEN_SOURCE_INVOICING_SLUG,
  PICK_BY_JOB,
  SHORT_ANSWER,
} from "./compared-tools";
import { OpenSourceInvoicingJsonLd } from "./open-source-invoicing-json-ld";
import {
  TableOfContents,
  type TableOfContentsEntry,
} from "./table-of-contents";

/**
 * `/open-source-invoicing-software`: a guide to eight open source invoicing tools, laid
 * out as an article with a byline, a contents list and a write-up per tool.
 *
 * The order is the reader's: the short answer, what we found and how we checked, the
 * table, each tool A to Z, how to choose, which one to pick, then the FAQ. Our own tool
 * is first in the table, which the line above it says, and its write-up opens with a
 * disclosure.
 *
 * Unlike the other landings it has no floating CTA: it would sit on top of the table and
 * the competitors' write-ups, and follow a reader who came for a fair comparison with an
 * ad. The page asks in the disclosure, the table and our own write-up instead.
 */
export function OpenSourceInvoicingLanding() {
  return (
    <>
      <OpenSourceInvoicingJsonLd />

      <div className="flex min-h-screen flex-col bg-white text-neutral-900">
        <Header />
        <main className="flex flex-1 flex-col pb-20 md:pb-28">
          <article className="mx-auto w-full max-w-[1120px] px-4 md:px-6">
            <header className="mx-auto max-w-[860px] pt-10 text-center md:pt-16">
              <nav
                aria-label="Breadcrumb"
                className="text-[13px] text-neutral-600"
              >
                <Link href="/" className={INLINE_LINK}>
                  Home
                </Link>
                <span aria-hidden="true" className="mx-1.5">
                  /
                </span>
                <span>Open source invoicing software</span>
              </nav>
              <h1 className="mx-auto mt-5 max-w-[820px] text-balance text-[36px] font-extrabold leading-[1.05] tracking-[-0.035em] md:text-[52px]">
                {OPEN_SOURCE_INVOICING_HEADLINE}
              </h1>
              <p className="mx-auto mt-5 max-w-[640px] text-pretty text-lg leading-relaxed text-neutral-700 md:text-[19px]">
                {OPEN_SOURCE_INVOICING_DEK}
              </p>
              <Byline />
            </header>

            <div className="mt-10 grid gap-14 md:mt-14 lg:grid-cols-[200px_minmax(0,740px)] lg:justify-center lg:gap-16">
              <TableOfContents entries={TOC} />

              <div className="min-w-0 text-[17px] leading-[1.7] text-neutral-800">
                <p className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-stone-50 px-4 py-3.5 text-[15px] leading-normal text-neutral-700">
                  <Info
                    aria-hidden="true"
                    className="mt-0.5 size-5 flex-none text-neutral-600"
                    strokeWidth={1.75}
                  />
                  <span>
                    We make EasyInvoicePDF, one of the eight. It&apos;s first in
                    the table; the write-ups run A to Z, and each one says where
                    the other tools do more than ours.{" "}
                    <TrackClick {...heroCtaEvent}>
                      <Link
                        href="/"
                        className={cn(INLINE_LINK, "font-semibold")}
                      >
                        Try EasyInvoicePDF
                      </Link>
                    </TrackClick>
                  </span>
                </p>

                <section
                  aria-labelledby="short-answer"
                  className="mt-6 rounded-2xl bg-[#f3f3f1] px-5 py-5 md:px-6"
                >
                  <h2
                    id="short-answer"
                    className="text-[13px] font-bold uppercase tracking-[0.05em] text-neutral-600"
                  >
                    The short answer
                  </h2>
                  <p className="mt-2 text-pretty text-neutral-900">
                    {SHORT_ANSWER}
                  </p>
                </section>

                <h2 id="what-we-found" className={H2}>
                  What we found
                </h2>
                <ul className={BULLETS}>
                  {FINDINGS.map((finding) => {
                    return <li key={finding}>{finding}</li>;
                  })}
                </ul>

                <h2 id="how-we-checked" className={H2}>
                  How we checked
                </h2>
                <ul className={BULLETS}>
                  {METHOD.map((step) => {
                    return <li key={step}>{step}</li>;
                  })}
                </ul>

                <ComparisonTable />

                <h2 id="the-tools" className={H2}>
                  The {COMPARED_TOOLS.length} tools, A to Z
                </h2>
                {COMPARED_TOOLS.map((tool, index) => {
                  return <ToolEntry key={tool.id} tool={tool} index={index} />;
                })}

                <h2 id="how-to-choose" className={H2}>
                  How to choose open source invoicing software
                </h2>
                {HOW_TO_CHOOSE.map((item) => {
                  return (
                    <div key={item.question}>
                      <h3 className="mt-7 text-xl font-bold tracking-[-0.015em]">
                        {item.question}
                      </h3>
                      <p className="mt-2 text-pretty">{item.answer}</p>
                    </div>
                  );
                })}

                <h2 id="which-to-pick" className={H2}>
                  Which one to pick
                </h2>
                <dl className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] overflow-hidden rounded-2xl border border-neutral-200 text-base">
                  {PICK_BY_JOB.map((row, index) => {
                    const tool = getComparedTool(row.toolId);
                    const rule = index > 0 ? "border-t border-neutral-200" : "";

                    return (
                      <div key={row.job} className="contents">
                        <dt className={cn("px-4 py-3 text-neutral-700", rule)}>
                          {row.job}
                        </dt>
                        <dd
                          className={cn("px-4 py-3 text-right font-bold", rule)}
                        >
                          <a href={`#${tool.id}`} className={INLINE_LINK}>
                            {tool.name}
                          </a>
                        </dd>
                      </div>
                    );
                  })}
                </dl>

                <h2 id="left-out" className={H2}>
                  Tools we left out
                </h2>
                <p className="mt-3">
                  These come up in the same searches but did not make the eight:
                </p>
                <ul className={BULLETS}>
                  {LEFT_OUT.map((item) => {
                    return (
                      <li key={item.name}>
                        <strong className="font-semibold text-neutral-900">
                          {item.name}
                        </strong>
                        : {item.reason}
                      </li>
                    );
                  })}
                </ul>

                {/* the answers stay open: the FAQPage markup promises they're on the page */}
                <h2 id="faq" className={H2}>
                  Questions people ask
                </h2>
                {OPEN_SOURCE_INVOICING_FAQ.map((item) => {
                  return (
                    <div key={item.question}>
                      <h3 className="mt-7 text-xl font-bold tracking-[-0.015em]">
                        {item.question}
                      </h3>
                      <p className="mt-2 text-pretty">{item.answer}</p>
                    </div>
                  );
                })}

                <h2 className="mt-14 text-2xl font-bold tracking-[-0.025em]">
                  Keep reading
                </h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                  {OPEN_SOURCE_INVOICING_RELATED.map((card) => {
                    return (
                      <li key={card.href}>
                        <Link
                          href={card.href}
                          className="group flex h-full flex-col gap-1 rounded-2xl border border-neutral-200 p-4 transition-colors hover:border-neutral-300 hover:bg-neutral-50"
                        >
                          <span className="flex items-start justify-between gap-2 text-[15px] font-semibold leading-snug">
                            {card.title}
                            <ArrowUpRight
                              aria-hidden="true"
                              className="size-4 flex-none text-neutral-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                              strokeWidth={1.75}
                            />
                          </span>
                          <span className="text-sm leading-snug text-neutral-600">
                            {card.description}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </article>
        </main>

        <Footer />
      </div>
    </>
  );
}

function Byline() {
  return (
    <div className="mt-7 flex items-center justify-center gap-3 text-left text-sm text-neutral-600">
      <img
        src={FOUNDER_AVATAR_URL}
        alt=""
        width={40}
        height={40}
        decoding="async"
        className="size-10 rounded-full object-cover"
      />
      <p>
        <Link
          href={OPEN_SOURCE_INVOICING_AUTHOR.href}
          rel="author"
          className="font-semibold text-neutral-900 hover:underline"
        >
          {OPEN_SOURCE_INVOICING_AUTHOR.name}
        </Link>
        , {OPEN_SOURCE_INVOICING_AUTHOR.role}
        <br />
        Updated {CHECKED_ON}
      </p>
    </div>
  );
}

/**
 * The facts table: a real `<table>` with a caption naming the lead keyword, which search
 * engines and AI answers lift far more readily than a grid of divs.
 */
function ComparisonTable() {
  return (
    <section aria-labelledby="comparison" className="scroll-mt-24">
      <h2 id="comparison" className={H2}>
        Open source invoicing software compared
      </h2>
      <p className="mt-3">
        EasyInvoicePDF is first because it&apos;s ours; the rest are A to Z.
        Prices are for the cheapest paid plan, per month.
      </p>
      <div className="mt-5 overflow-x-auto rounded-2xl border border-neutral-200">
        <table className="w-full min-w-[700px] border-collapse text-left text-[15px] leading-[1.45]">
          <caption className="sr-only">
            Open source invoicing software compared: license, free limits,
            hosting price and features, checked {CHECKED_ON}
          </caption>
          <thead>
            <tr className="bg-neutral-50">
              {TABLE_HEADERS.map((header) => {
                return (
                  <th
                    key={header}
                    scope="col"
                    className="whitespace-nowrap border-b border-neutral-200 px-3 py-3 text-[13px] font-semibold text-neutral-700 first:pl-4 last:pr-4"
                  >
                    {header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {getTableOrder().map((tool, index) => {
              const cell = cn(
                "px-3 py-3.5 align-top first:pl-4 last:pr-4",
                index > 0 && "border-t border-neutral-100",
              );

              return (
                <tr key={tool.id}>
                  <th
                    scope="row"
                    className={cn(
                      cell,
                      "sticky left-0 min-w-[130px] bg-white font-semibold",
                    )}
                  >
                    <a href={`#${tool.id}`} className={INLINE_LINK}>
                      {tool.name}
                    </a>
                  </th>
                  <td className={cn(cell, "whitespace-nowrap")}>
                    {tool.license}
                    <span className="mt-0.5 block text-xs text-neutral-600">
                      {tool.licenseNote}
                    </span>
                  </td>
                  <td className={cn(cell, "min-w-[160px]")}>
                    {tool.freeLimits}
                  </td>
                  <td className={cn(cell, "min-w-[96px]")}>{tool.paidFrom}</td>
                  <td className={cell}>{tool.recurring ? "Yes" : "No"}</td>
                  <td className={cn(cell, "min-w-[136px]")}>
                    {tool.bestFor}
                    {tool.ours ? (
                      <TrackClick {...tableCtaEvent}>
                        <Link
                          href="/"
                          className="mt-2 flex w-fit items-center rounded-full bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-neutral-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                        >
                          Make an invoice, free →
                        </Link>
                      </TrackClick>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[13px] leading-normal text-neutral-600">
        Limits and prices from each vendor&apos;s pricing page, checked{" "}
        {CHECKED_ON}. Tool names jump to the write-up.
      </p>
    </section>
  );
}

interface ToolEntryProps {
  tool: (typeof COMPARED_TOOLS)[number];
  /** Its place in the A to Z list, for the numbered heading. */
  index: number;
}

/**
 * One tool's write-up: a numbered `h3` with its name and an anchor (tool names have
 * searches of their own), who it suits, what it is, the facts, what it's good at and
 * leaves out, and the price.
 */
function ToolEntry({ tool, index }: ToolEntryProps) {
  const facts = [
    { label: "License", value: `${tool.license}, ${tool.licenseNote}` },
    { label: "Hosted", value: tool.hosted },
    { label: "Self-host on", value: tool.selfHost },
    { label: "Last release", value: tool.lastRelease },
  ];

  return (
    <section
      id={tool.id}
      aria-labelledby={`${tool.id}-heading`}
      className="mt-12 scroll-mt-24 border-t border-neutral-200 pt-10"
    >
      <h3
        id={`${tool.id}-heading`}
        className="text-[26px] font-bold leading-tight tracking-[-0.025em]"
      >
        {index + 1}. {tool.name}
      </h3>
      <p className="mt-1 text-[15px] text-neutral-600">
        Best for: {tool.bestFor.toLowerCase()}
      </p>
      <p className="mt-4 text-pretty">{tool.lead}</p>
      <figure className="mt-6">
        <Image
          src={`/${OPEN_SOURCE_INVOICING_SLUG}/${tool.id}.webp`}
          alt={tool.screenshotAlt}
          width={1280}
          height={800}
          sizes="(min-width: 1024px) 740px, 100vw"
          className="w-full rounded-xl border border-neutral-200"
        />
        <figcaption className="mt-2 text-[13px] text-neutral-600">
          {tool.screenshotAlt}, {CHECKED_ON}.
        </figcaption>
      </figure>
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 sm:grid-cols-4">
        {facts.map((fact) => {
          return (
            <div key={fact.label} className="bg-neutral-50 px-3.5 py-3">
              <dt className="text-xs text-neutral-600">{fact.label}</dt>
              <dd className="mt-1 text-[15px] font-semibold leading-snug text-neutral-900">
                {fact.value}
              </dd>
            </div>
          );
        })}
        <div className="col-span-2 bg-neutral-50 px-3.5 py-3 sm:col-span-4">
          <dt className="text-xs text-neutral-600">Features</dt>
          <dd className="mt-1.5">
            <ul className="flex flex-wrap gap-1.5">
              {tool.features.map((feature) => {
                return (
                  <li
                    key={feature}
                    className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[13px] font-medium leading-5 text-neutral-800"
                  >
                    {feature}
                  </li>
                );
              })}
            </ul>
          </dd>
        </div>
      </dl>
      <div className="mt-4 grid overflow-hidden rounded-xl border border-neutral-200 sm:grid-cols-2">
        <ProsConsList
          title="Good at"
          items={tool.good}
          icon={
            <span className="flex size-[22px] items-center justify-center rounded-full bg-green-100 text-green-700">
              <Plus className="size-3.5" strokeWidth={2.75} />
            </span>
          }
          className="bg-white"
        />
        <ProsConsList
          title="Leaves out"
          items={tool.missing}
          icon={
            <span className="flex size-[22px] items-center justify-center rounded-full bg-orange-100 text-orange-700">
              <Minus className="size-3.5" strokeWidth={2.75} />
            </span>
          }
          className="border-t border-neutral-200 bg-neutral-50 sm:border-l sm:border-t-0"
        />
      </div>
      <p className="mt-5">
        <strong className="font-semibold text-neutral-900">Pricing:</strong>{" "}
        {tool.pricing}
      </p>
      <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
        {tool.ours ? (
          <TrackClick {...inlineCtaEvent}>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-[10px] bg-neutral-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
            >
              Make an invoice, free
            </Link>
          </TrackClick>
        ) : (
          <ExternalLink href={`https://${tool.site}`}>Website</ExternalLink>
        )}
        <ExternalLink href={`https://github.com/${tool.repo}`}>
          Code on GitHub
        </ExternalLink>
      </p>
    </section>
  );
}

interface ProsConsListProps {
  /** The heading over the list, "Good at" or "Leaves out". */
  title: string;
  items: readonly string[];
  /** The round marker beside the heading; decorative, since the heading says it. */
  icon: ReactNode;
  className?: string;
}

/** One half of a tool's pros and cons box. */
function ProsConsList({ title, items, icon, className }: ProsConsListProps) {
  return (
    <div className={cn("px-5 py-4", className)}>
      <h4 className="flex items-center gap-2 text-[15px] font-bold text-neutral-900">
        <span aria-hidden="true">{icon}</span>
        {title}
      </h4>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed marker:text-neutral-400">
        {items.map((item) => {
          return <li key={item}>{item}</li>;
        })}
      </ul>
    </div>
  );
}

interface ExternalLinkProps {
  href: string;
  children: ReactNode;
}

function ExternalLink({ href, children }: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(INLINE_LINK, "inline-flex items-center gap-1")}
    >
      {children}
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5"
        strokeWidth={1.75}
      />
    </a>
  );
}

const heroCtaEvent = seoCtaClickEvent({
  slug: OPEN_SOURCE_INVOICING_SLUG,
  position: "hero",
});
const tableCtaEvent = seoCtaClickEvent({
  slug: OPEN_SOURCE_INVOICING_SLUG,
  position: "table",
});
const inlineCtaEvent = seoCtaClickEvent({
  slug: OPEN_SOURCE_INVOICING_SLUG,
  position: "inline",
});

const TABLE_HEADERS = [
  "Tool",
  "License",
  "Free limits",
  "Paid from",
  "Recurring",
  "Best for",
] as const;

const TOC: TableOfContentsEntry[] = [
  { id: "short-answer", label: "The short answer", nested: false },
  { id: "what-we-found", label: "What we found", nested: false },
  { id: "how-we-checked", label: "How we checked", nested: false },
  { id: "comparison", label: "Comparison table", nested: false },
  { id: "the-tools", label: "The tools", nested: false },
  ...COMPARED_TOOLS.map((tool, index) => {
    return { id: tool.id, label: `${index + 1}. ${tool.name}`, nested: true };
  }),
  { id: "how-to-choose", label: "How to choose", nested: false },
  { id: "which-to-pick", label: "Which one to pick", nested: false },
  { id: "left-out", label: "Tools we left out", nested: false },
  { id: "faq", label: "Questions people ask", nested: false },
];

const H2 =
  "mt-14 scroll-mt-24 text-balance text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-neutral-950 md:text-[32px]";

const BULLETS = "mt-4 list-disc space-y-2 pl-5 marker:text-neutral-400";

const INLINE_LINK =
  "text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";
