import { ArrowRight, ArrowUpRight, Mail, Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Footer } from "@/app/(components)/footer";
import { Header } from "@/app/(components)/header";
import { seoCtaClickEvent } from "@/app/(main)/(seo-landings)/components/seo-cta-click-event";
import { TrackClick } from "@/components/track-click";
import { FOUNDER_AVATAR_URL } from "@/config";
import { cn } from "@/lib/utils";

import { ArticleActions } from "./article-actions";
import {
  getOpenSourceInvoicingReadingMinutes,
  OPEN_SOURCE_INVOICING_MARKDOWN_PATH,
} from "./build-open-source-invoicing-markdown";
import {
  CHECKED_ON,
  COMPARED_TOOLS,
  FINDINGS,
  getComparedTool,
  getDisplayOrder,
  getSources,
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
  PUBLISHED_ON,
  SHORT_ANSWER_INTRO,
  SHORT_ANSWER_PICKS,
  UPDATED_ON,
} from "./compared-tools";
import { OpenSourceInvoicingJsonLd } from "./open-source-invoicing-json-ld";
import { SummarizeWithAi } from "./summarize-with-ai";
import {
  BackToTop,
  MobileTableOfContents,
  TableOfContents,
  type TableOfContentsEntry,
} from "./table-of-contents";

/**
 * `/open-source-invoicing-software`: a guide to eight open source invoicing tools, laid
 * out as an article: a reading column with the contents in a rail on the right.
 *
 * The order is the reader's: the short answer and a strip of key facts, what we found and
 * how we checked, the table, each tool (ours first, then A to Z), how to choose, which one
 * to pick, the FAQ, then the sources, the author and the dates. Our own tool is first in
 * the table, which the line above it says, and its write-up opens with a disclosure. The
 * byline already names the author as our founder, so there is no disclosure box above the
 * article.
 *
 * On wide screens (1180px and up) the contents sit in a sticky rail on the right, with
 * "Back to top" and the "Summarize with AI" links under them. Below that the rail goes,
 * and a collapsible "On this page" card under the facts takes its place.
 *
 * The page asks for a click in one place, the button in our own write-up. It has no
 * floating CTA and no button in the table: both would turn a fair comparison into an
 * ad, the table being the part search engines and AI answers quote.
 */
export function OpenSourceInvoicingLanding() {
  return (
    <>
      <OpenSourceInvoicingJsonLd />

      <div className="flex min-h-screen flex-col bg-white text-neutral-900">
        <Header />
        <main className="flex flex-1 flex-col pb-20 md:pb-28">
          <article
            id="top"
            className={cn(
              "mx-auto grid w-full max-w-[720px] scroll-mt-24 px-4 [grid-template-areas:'head'_'body'_'after'] md:box-content md:px-6",
              "min-[1180px]:max-w-[992px] min-[1180px]:grid-cols-[minmax(0,720px)_208px] min-[1180px]:gap-x-16 min-[1180px]:[grid-template-areas:'head_toc'_'body_toc'_'after_toc']",
            )}
          >
            <header className="pt-8 [grid-area:head] md:pt-12">
              <nav
                aria-label="Breadcrumb"
                className="flex gap-2 text-[13.5px] text-neutral-500"
              >
                <Link
                  href="/"
                  className="text-neutral-700 transition-colors hover:text-neutral-950"
                >
                  Home
                </Link>
                <span aria-hidden="true">/</span>
                <span>Open source invoicing software</span>
              </nav>
              <p className="mt-8 text-sm text-neutral-500 md:mt-10">
                Comparison <span aria-hidden="true">·</span>{" "}
                {getOpenSourceInvoicingReadingMinutes()} min read
              </p>
              <h1 className="mt-3 text-balance text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-neutral-950 md:text-[48px]">
                {OPEN_SOURCE_INVOICING_HEADLINE}
              </h1>
              <p className="mt-4 max-w-[62ch] text-pretty text-lg leading-relaxed text-neutral-700">
                {OPEN_SOURCE_INVOICING_DEK}
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                <Byline />
                <ArticleActions />
              </div>
              <SummarizeWithAi
                variant="row"
                className="mt-5 min-[1180px]:hidden"
              />
              <ShortAnswer />
              <KeyFacts />
              <MobileTableOfContents entries={TOC} />
            </header>

            <div className="mt-12 min-w-0 text-[17px] leading-[1.7] text-neutral-800 [grid-area:body]">
              <h2 id="what-we-found" className={cn(H2, "mt-0")}>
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
                The {COMPARED_TOOLS.length} tools
              </h2>
              {getDisplayOrder().map((tool, index) => {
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
              {/* the same cards as the FAQ on the other SEO landings */}
              <div className="mt-6 flex flex-col gap-2">
                {OPEN_SOURCE_INVOICING_FAQ.map((item) => {
                  return (
                    <div
                      key={item.question}
                      className="rounded-[14px] bg-stone-100 px-5 py-[18px]"
                    >
                      <h3 className="text-base font-semibold">
                        {item.question}
                      </h3>
                      <p className="mt-2 text-pretty text-[15px] leading-relaxed text-neutral-700">
                        {item.answer}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <footer className="min-w-0 [grid-area:after]">
              <Sources />
              <AuthorCard />
              <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-neutral-500">
                <span>Published {PUBLISHED_ON}</span>
                {UPDATED_ON ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Updated {UPDATED_ON}</span>
                  </>
                ) : null}
                <span aria-hidden="true">·</span>
                <a
                  href={OPEN_SOURCE_INVOICING_MARKDOWN_PATH}
                  className="underline decoration-neutral-300 underline-offset-[3px] transition-colors hover:text-neutral-950 hover:decoration-neutral-900"
                >
                  Markdown
                </a>
                <BackToTop className="ml-auto min-[1180px]:hidden" />
              </p>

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
            </footer>

            {/* the rail has no place in the one-column grid, where the "On this page" card stands in */}
            <div className="hidden pt-8 [grid-area:toc] md:pt-12 min-[1180px]:block">
              <TableOfContents entries={TOC}>
                <SummarizeWithAi variant="rail" />
              </TableOfContents>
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
    <div className="flex items-center gap-3">
      <img
        src={FOUNDER_AVATAR_URL}
        alt=""
        width={44}
        height={44}
        decoding="async"
        className="size-11 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
      />
      <p className="text-[13.5px] leading-snug text-neutral-500">
        <Link
          href={OPEN_SOURCE_INVOICING_AUTHOR.href}
          rel="author"
          className="block text-[15px] font-semibold text-neutral-950 underline-offset-[3px] hover:underline"
        >
          {OPEN_SOURCE_INVOICING_AUTHOR.name}
        </Link>
        Published {PUBLISHED_ON}
        {UPDATED_ON ? ` · Updated ${UPDATED_ON}` : null}
      </p>
    </div>
  );
}

/**
 * The strip of four facts under the short answer: one row of four on wide screens, two by
 * two on a phone. The numbers are counted from the data, so they follow it.
 */
function KeyFacts() {
  const openSourceCount = COMPARED_TOOLS.filter((tool) => {
    return tool.licenseNote === "OSI-approved";
  }).length;
  const noAccount = getDisplayOrder()
    .filter((tool) => {
      return tool.freeLimits === "None, no account";
    })
    .map((tool) => {
      return tool.name;
    })
    .join(", ");

  const facts = [
    { label: "Tools compared", value: String(COMPARED_TOOLS.length) },
    {
      label: "OSI open source",
      value: `${String(openSourceCount)} of ${String(COMPARED_TOOLS.length)}`,
    },
    { label: "No account needed", value: noAccount },
    { label: "Facts checked", value: CHECKED_ON },
  ];

  return (
    <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-neutral-200 ring-1 ring-neutral-200 sm:grid-cols-4">
      {facts.map((fact) => {
        return (
          <div key={fact.label} className="bg-white px-4 pb-4 pt-3.5 sm:px-5">
            <dt className="text-[12.5px] font-semibold text-neutral-500">
              {fact.label}
            </dt>
            <dd className="mt-1 text-pretty text-[15px] font-semibold leading-snug text-neutral-950">
              {fact.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * Where the facts came from: each tool's repository and site, numbered, with the publisher
 * beside each link and the day they were checked above the list.
 */
function Sources() {
  return (
    <section aria-labelledby="sources" className="mt-14">
      <h2 id="sources" className={cn(H2, "mt-0")}>
        Sources
      </h2>
      <p className="mt-2 text-[15px] text-neutral-500">
        Checked on {CHECKED_ON}.
      </p>
      <ol className="mt-4 border-t border-neutral-200">
        {getSources().map((source, index) => {
          return (
            <li
              key={source.url}
              className="relative border-b border-neutral-200 py-3 pl-9 text-[15px] leading-normal"
            >
              <span className="absolute left-0 top-3 text-[13px] font-semibold tabular-nums leading-[22px] text-neutral-500">
                {index + 1}
              </span>
              <span className="flex flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(INLINE_LINK, "w-fit [overflow-wrap:anywhere]")}
                >
                  {source.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <span className="text-[13.5px] text-neutral-500">
                  {source.publisher}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** "Written by": the founder's photo, name and role, a link to their page and a mail link for corrections. */
function AuthorCard() {
  const author = OPEN_SOURCE_INVOICING_AUTHOR;
  const correctionHref = `mailto:${author.email}?subject=${encodeURIComponent(
    `Correction: ${OPEN_SOURCE_INVOICING_HEADLINE}`,
  )}`;

  return (
    <section
      aria-label="About the author"
      className="mt-14 flex flex-col gap-4 rounded-[20px] bg-white p-6 shadow-[0_0_0_1px_rgba(24,24,27,0.07),0_1px_2px_rgba(24,24,27,0.04),0_18px_36px_-28px_rgba(24,24,27,0.28)] sm:flex-row sm:gap-5 sm:p-7"
    >
      <img
        src={FOUNDER_AVATAR_URL}
        alt=""
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        className="size-16 flex-none rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
      />
      <div>
        <p className="text-[12.5px] font-semibold text-neutral-500">
          Written by
        </p>
        <p className="mt-0.5 text-xl font-semibold tracking-[-0.018em] text-neutral-950">
          <Link
            href={author.href}
            rel="author"
            className="underline-offset-[3px] hover:underline"
          >
            {author.name}
          </Link>
        </p>
        <p className="text-[15px] text-neutral-600">{author.role}</p>
        <p className="mt-3.5 flex flex-wrap gap-x-6 gap-y-2 text-[14.5px] font-semibold text-neutral-950">
          <Link
            href={author.href}
            className="group inline-flex items-center gap-1.5 underline-offset-[3px] hover:underline"
          >
            About Vlad
            <ArrowRight
              aria-hidden="true"
              className="size-[15px] transition-transform duration-200 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5"
              strokeWidth={2}
            />
          </Link>
          <a
            href={correctionHref}
            className="inline-flex items-center gap-1.5 underline-offset-[3px] hover:underline"
          >
            Suggest a correction
            <Mail
              aria-hidden="true"
              className="size-[15px]"
              strokeWidth={1.8}
            />
          </a>
        </p>
      </div>
    </section>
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
        We make EasyInvoicePDF, so it&apos;s listed first here and below; the
        rest run A to Z. Prices are for the cheapest paid plan, per month.
      </p>
      {/* relative: the links' screen-reader text is absolutely placed, and without a positioned
          scroller here it escapes the scroll box and widens the whole page on a phone */}
      <div className="relative mt-5 overflow-x-auto rounded-2xl border border-neutral-200">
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
                    className="whitespace-nowrap border-b border-neutral-200 px-2.5 py-3 text-[13px] font-semibold text-neutral-700 first:pl-4 last:pr-4"
                  >
                    {header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {getDisplayOrder().map((tool, index) => {
              const cell = cn(
                "px-2.5 py-3.5 align-top first:pl-4 last:pr-4",
                index > 0 && "border-t border-neutral-100",
              );

              return (
                <tr key={tool.id}>
                  <th
                    scope="row"
                    className={cn(
                      cell,
                      "sticky left-0 min-w-[120px] bg-white font-semibold",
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
                  <td className={cn(cell, "min-w-[120px]")}>
                    {tool.freeLimits}
                  </td>
                  <td className={cn(cell, "min-w-[80px]")}>{tool.paidFrom}</td>
                  <td className={cell}>{tool.recurring ? "Yes" : "No"}</td>
                  <td className={cn(cell, "min-w-[112px]")}>{tool.bestFor}</td>
                  <td className={cn(cell, "whitespace-nowrap")}>
                    <ExternalLink href={`https://${tool.site}`}>
                      Visit
                      <span className="sr-only">
                        {" "}
                        {tool.name}
                        {isRepositoryOnly(tool) ? " on GitHub" : ""}
                      </span>
                    </ExternalLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[13px] leading-normal text-neutral-600">
        Limits and prices from each vendor&apos;s pricing page, checked{" "}
        {CHECKED_ON}. Tool names jump to the write-up; the last column opens the
        tool&apos;s own site.
      </p>
    </section>
  );
}

/**
 * The answer box under the byline: what open source means here, then one row per job
 * with the tools to start with. Each tool links to its write-up further down.
 */
function ShortAnswer() {
  return (
    <section
      aria-labelledby="short-answer"
      className="mt-7 scroll-mt-24 rounded-2xl bg-[#f3f3f1] px-5 pb-2.5 pt-5 md:px-6"
    >
      <h2
        id="short-answer"
        className="text-[12.5px] font-semibold text-neutral-500"
      >
        Short answer
      </h2>
      <p className="mt-2 text-pretty text-neutral-900">{SHORT_ANSWER_INTRO}</p>
      <dl className="mt-3.5">
        {SHORT_ANSWER_PICKS.map((pick) => {
          return (
            <div
              key={pick.need}
              className="grid gap-2 border-t border-neutral-200 py-3.5 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-4"
            >
              <dt className="text-[15px] font-semibold leading-6 text-neutral-900">
                {pick.need}
              </dt>
              <dd className="flex flex-col gap-1">
                <span className="flex flex-wrap gap-1.5">
                  {pick.toolIds.map((toolId) => {
                    return (
                      <a key={toolId} href={`#${toolId}`} className={TOOL_CHIP}>
                        {getComparedTool(toolId).name}
                      </a>
                    );
                  })}
                </span>
                {pick.note ? (
                  <span className="text-[13px] leading-5 text-neutral-600">
                    {pick.note}
                  </span>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

interface ToolEntryProps {
  tool: (typeof COMPARED_TOOLS)[number];
  /** Its place on the page, for the numbered heading. */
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
      <p className="mt-2.5 flex w-fit max-w-full overflow-hidden rounded-full text-[13px] leading-5">
        <span className="shrink-0 border-r border-neutral-300 bg-neutral-900 py-1 pl-3 pr-2.5 font-semibold text-white">
          Best for<span className="sr-only">:</span>
        </span>
        <span className="bg-neutral-200 py-1 pl-2.5 pr-3 font-medium text-neutral-900">
          {tool.bestFor}
        </span>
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

/**
 * A tool chip in the short answer. On a mouse its border darkens a little; it doesn't
 * move or change fill. Pressing it shrinks it slightly, like the site's buttons.
 */
const TOOL_CHIP = cn(
  "inline-flex rounded-full bg-white px-2.5 py-0.5 text-sm font-semibold leading-[22px] text-neutral-900 ring-1 ring-inset ring-neutral-300",
  "transition-[box-shadow,transform] duration-150 ease-out",
  "[@media(hover:hover)_and_(pointer:fine)]:hover:ring-neutral-500",
  "active:scale-[98%]",
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900",
);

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
  "Site",
] as const;

/** A tool whose only site is its GitHub repository, as Crater's is. */
function isRepositoryOnly(tool: (typeof COMPARED_TOOLS)[number]) {
  return tool.site.startsWith("github.com/");
}

const TOC: TableOfContentsEntry[] = [
  { id: "short-answer", label: "Short answer", nested: false },
  { id: "what-we-found", label: "What we found", nested: false },
  { id: "how-we-checked", label: "How we checked", nested: false },
  { id: "comparison", label: "Comparison table", nested: false },
  { id: "the-tools", label: "The tools", nested: false },
  ...getDisplayOrder().map((tool, index) => {
    return { id: tool.id, label: `${index + 1}. ${tool.name}`, nested: true };
  }),
  { id: "how-to-choose", label: "How to choose", nested: false },
  { id: "which-to-pick", label: "Which one to pick", nested: false },
  { id: "left-out", label: "Tools we left out", nested: false },
  { id: "faq", label: "Questions people ask", nested: false },
  { id: "sources", label: "Sources", nested: false },
];

const H2 =
  "mt-14 scroll-mt-24 text-balance text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-neutral-950 md:text-[32px]";

const BULLETS = "mt-4 list-disc space-y-2 pl-5 marker:text-neutral-400";

const INLINE_LINK =
  "text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";
