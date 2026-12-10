/**
 * The content of `/open-source-invoicing-software`: a guide to eight open source invoicing
 * tools, written as an article with a byline.
 *
 * Every license, price, limit and release here is a fact about someone else's product, so
 * check it against the tool's own site and repository before changing `CHECKED_ON`.
 */

import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_INVOICE_PDF_LANGUAGES,
} from "@/app/schema";

export const OPEN_SOURCE_INVOICING_SLUG = "open-source-invoicing-software";

/** When the facts below were last checked, shown in the byline and under the table. */
export const CHECKED_ON = "4 December 2026";

/** The same day, for `dateModified` in the page's structured data. */
export const CHECKED_ON_ISO = "2026-12-04";

/** When the guide first went up, for `datePublished`. */
export const PUBLISHED_ON_ISO = "2026-12-04";

/** The same day, as the byline and the line under the author card show it. */
export const PUBLISHED_ON = "4 December 2026";

/**
 * When the facts were last checked, if that's after {@link PUBLISHED_ON}: the byline and
 * the line under the author card show "Updated" only then.
 */
export const UPDATED_ON: string | null =
  (CHECKED_ON as string) === PUBLISHED_ON ? null : CHECKED_ON;

export interface ComparedTool {
  /** The tool's anchor on the page, which the table and the contents list link to. */
  id: string;
  name: string;
  /** EasyInvoicePDF itself: first in the table, and its write-up says we make it. */
  ours: boolean;
  /** Who it suits, in a few words: the table's last column and the line under its heading. */
  bestFor: string;
  license: string;
  /** Whether the license is OSI-approved open source, or what it is instead. */
  licenseNote: string;
  /** What you need to self-host it. */
  selfHost: string;
  /** What the free version allows, for the table. */
  freeLimits: string;
  /** The cheapest paid plan, or why there is none, for the table. */
  paidFrom: string;
  /** What it does, for the "Features" row of the facts under its write-up. */
  features: readonly string[];
  /** The hosted offer, for the facts under its write-up. */
  hosted: string;
  recurring: boolean;
  /** The latest GitHub release and its month, as checked. */
  lastRelease: string;
  /** The tool's own site, without the scheme. */
  site: string;
  /** `owner/name` on GitHub. */
  repo: string;
  /**
   * What `public/open-source-invoicing-software/<id>.webp` shows: a 1280×800 capture of
   * the tool's homepage (or repository, or app) taken on `CHECKED_ON`.
   */
  screenshotAlt: string;
  /** The write-up's opening paragraph: what the tool is, in the words AI answers quote. */
  lead: string;
  good: readonly string[];
  missing: readonly string[];
  pricing: string;
}

/**
 * Kept A to Z here. The page shows them in {@link getDisplayOrder}: ours first, which the
 * line above the table says, then A to Z.
 */
export const COMPARED_TOOLS = [
  {
    id: "akaunting",
    features: [
      "Invoices and bills",
      "Recurring invoices",
      "Expenses",
      "Bank accounts",
      "Financial reports",
      "Multi-currency",
      "Client portal",
    ],
    screenshotAlt: "Akaunting's homepage",
    name: "Akaunting",
    ours: false,
    bestFor: "Invoices inside your accounting",
    license: "BSL 1.1",
    licenseNote: "Source-available",
    selfHost: "Laravel, PHP",
    freeLimits:
      "Self-hosted: 1 company, 1 user plus an accountant, 1,000 invoices",
    paidFrom: "Cloud $12/mo",
    hosted: "Cloud from $12/mo",
    recurring: true,
    lastRelease: "3.3.2, Nov 2026",
    site: "akaunting.com",
    repo: "akaunting/akaunting",
    lead: "Akaunting is accounting software that also sends invoices, so bills, bank accounts and reports sit next to them. The code is public under the Business Source License 1.1, and free use is capped at one company, one user plus an accountant, and 1,000 invoices.",
    good: [
      "Invoices, expenses, bank accounts and reports in one app",
      "Cloud plans if you'd rather not run a server",
      "Still shipping: 3.3.2 came out in November 2026",
    ],
    missing: [
      "Not OSI open source, and the free tier is capped",
      "A lot of app if all you do is send invoices",
    ],
    pricing:
      "Self-hosting is free within the limits above; paid on-premise plans start at $72 a year. Cloud starts at $12 a month, or $8 a month paid yearly.",
  },
  {
    id: "crater",
    features: [
      "Estimates",
      "Recurring invoices",
      "Expenses",
      "Payment records",
      "Multi-currency",
      "Customer portal",
    ],
    screenshotAlt: "Crater's GitHub repository",
    name: "Crater",
    ours: false,
    bestFor: "Installs that already run it",
    license: "AGPL-3.0",
    licenseNote: "OSI-approved",
    selfHost: "Laravel, PHP",
    freeLimits: "None, self-hosted only",
    paidFrom: "No hosted plan",
    hosted: "None",
    recurring: true,
    lastRelease: "6.0.6, Mar 2022",
    site: "github.com/crater-invoice-inc/crater",
    repo: "crater-invoice-inc/crater",
    lead: "Crater is a self-hosted Laravel app for estimates, invoices, expenses and recurring billing, under AGPL-3.0. Its last release, 6.0.6, came out in March 2022, and its old website now points to a different product from the same company.",
    good: [
      "Estimates, expenses and recurring invoices",
      "AGPL-3.0, so shared changes stay open",
    ],
    missing: ["No release since March 2022", "No hosted plan"],
    pricing: "Free to self-host. There's no hosted plan.",
  },
  {
    id: "easyinvoicepdf",
    features: [
      "Live PDF preview",
      "Two templates",
      `Invoices in ${SUPPORTED_INVOICE_PDF_LANGUAGES.length} languages`,
      `${SUPPORTED_CURRENCIES.length} currencies`,
      "VAT, GST or sales tax",
      "Saved sellers and buyers",
      "Share by link",
    ],
    screenshotAlt: "The EasyInvoicePDF editor with its live PDF preview",
    name: "EasyInvoicePDF",
    ours: true,
    bestFor: "One invoice today, no account",
    license: "AGPL-3.0",
    licenseNote: "OSI-approved",
    selfHost: "Next.js",
    freeLimits: "None, no account",
    paidFrom: "No paid plan",
    hosted: "Free, in your browser",
    recurring: false,
    lastRelease: "v1.0.7, Nov 2026",
    site: "easyinvoicepdf.com",
    repo: "VladSez/easy-invoice-pdf",
    lead: "Disclosure: we build this one. EasyInvoicePDF is an invoice generator that runs in your browser. You fill in a form, the PDF preview updates as you type, and you download the file. There's no account, and the invoice data stays on your device.",
    good: [
      "No account, and nothing is uploaded",
      "Live preview, two templates, many languages and currencies",
      "Share an invoice as a link, or self-host the Next.js app",
    ],
    missing: [
      "No recurring invoices, reminders or payment tracking",
      "No client list beyond what your browser saves",
    ],
    pricing:
      "Free, with no paid plan and no invoice limit. No watermark across the invoice, only a small footer credit.",
  },
  {
    id: "invoice-ninja",
    features: [
      "Quotes",
      "Recurring invoices",
      "Online payments",
      "Client portal",
      "Expenses",
      "Time tracking",
      "Projects and tasks",
    ],
    screenshotAlt: "Invoice Ninja's homepage",
    name: "Invoice Ninja",
    ours: false,
    bestFor: "Full billing with a client portal",
    license: "Elastic 2.0",
    licenseNote: "Source-available",
    selfHost: "Laravel, PHP",
    freeLimits: "Hosted: 5 clients. Self-hosted: no client limit",
    paidFrom: "Pro $14/mo",
    hosted: "Free up to 5 clients; Pro $14/mo",
    recurring: true,
    lastRelease: "v5.14.1, Nov 2026",
    site: "invoiceninja.com",
    repo: "invoiceninja/invoiceninja",
    lead: "Invoice Ninja has the most features of the eight: quotes, recurring invoices, online payments, time tracking and a client portal. Version 5 is published under the Elastic License 2.0, which lets you read and self-host the code but isn't an OSI-approved open source license.",
    good: [
      "The most complete feature set here",
      "A free hosted plan, or run it on your own server",
      "Frequent releases: v5.14.1 in November 2026",
    ],
    missing: [
      "Source-available, not open source",
      "More setup and settings than the others",
    ],
    pricing:
      "The hosted free plan covers 5 clients with unlimited invoices. Pro is $14 a month or $140 a year, and Enterprise starts at $18 a month. Self-hosting is free.",
  },
  {
    id: "invoiceplane",
    features: [
      "Quotes",
      "Recurring invoices",
      "Payment records",
      "Client records",
      "Custom fields",
      "Multi-language",
    ],
    screenshotAlt: "InvoicePlane's homepage",
    name: "InvoicePlane",
    ours: false,
    bestFor: "Light billing on cheap PHP hosting",
    license: "MIT",
    licenseNote: "OSI-approved",
    selfHost: "PHP",
    freeLimits: "None, self-hosted only",
    paidFrom: "No hosted plan",
    hosted: "None",
    recurring: true,
    lastRelease: "v1.7.2, Aug 2026",
    site: "invoiceplane.com",
    repo: "InvoicePlane/InvoicePlane",
    lead: "InvoicePlane is an MIT-licensed PHP app for quotes, invoices, payments and clients that you host yourself. Volunteers maintain it as a hobby project, not a company product.",
    good: [
      "MIT, the most permissive license here",
      "Runs on cheap shared PHP hosting",
      "Still releasing: v1.7.2 in August 2026",
    ],
    missing: [
      "The interface looks dated (our opinion)",
      "No hosted plan or paid support",
    ],
    pricing: "Free to self-host. There's no hosted plan.",
  },
  {
    id: "invoiceshelf",
    features: [
      "Estimates",
      "Recurring invoices",
      "Expenses",
      "Payment records",
      "Multi-currency",
      "Customer portal",
    ],
    screenshotAlt: "InvoiceShelf's homepage",
    name: "InvoiceShelf",
    ours: false,
    bestFor: "A maintained self-hosted app",
    license: "AGPL-3.0",
    licenseNote: "OSI-approved",
    selfHost: "Laravel, PHP",
    freeLimits: "None, self-hosted only",
    paidFrom: "No hosted plan",
    hosted: "None",
    recurring: true,
    lastRelease: "2.4.8, Nov 2026",
    site: "invoiceshelf.com",
    repo: "InvoiceShelf/InvoiceShelf",
    lead: "InvoiceShelf started as a fork of Crater and kept going after Crater stopped. It's a self-hosted app under AGPL-3.0 with estimates, expenses, payment tracking and recurring invoices, and it ships regular releases.",
    good: [
      "Everything Crater does, still maintained",
      "Recent release: 2.4.8 in November 2026",
    ],
    missing: [
      "No hosted plan",
      "You run the server, the updates and the backups",
    ],
    pricing: "Free to self-host. There's no hosted plan.",
  },
  {
    id: "invoify",
    features: [
      "PDF export",
      "Templates",
      "Saved senders and clients",
      "Signature",
      "Export to JSON, CSV or XML",
      "Multi-currency",
    ],
    screenshotAlt: "The Invoify editor",
    name: "Invoify",
    ours: false,
    bestFor: "A bare-bones browser invoice",
    license: "MIT",
    licenseNote: "OSI-approved",
    selfHost: "Next.js",
    freeLimits: "None, no account",
    paidFrom: "No paid plan",
    hosted: "Free web app",
    recurring: false,
    lastRelease: "No tagged releases",
    site: "invoify.vercel.app",
    repo: "al1abb/invoify",
    lead: "Invoify is an MIT-licensed invoice generator built with Next.js. You fill in a form and export a PDF, with no account, and your data is saved in the browser.",
    good: ["No sign-up and no paid tier", "MIT license if you want to fork it"],
    missing: [
      "No recurring invoices or online payments",
      "No tagged releases; the last code change was in August 2026",
    ],
    pricing: "Free to use online or to self-host.",
  },
  {
    id: "solidinvoice",
    features: [
      "Quotes",
      "Recurring invoices",
      "Online payments",
      "Payment reminders",
      "Multi-currency",
      "API",
    ],
    screenshotAlt: "SolidInvoice's homepage",
    name: "SolidInvoice",
    ours: false,
    bestFor: "Work that starts with a quote",
    license: "MIT",
    licenseNote: "OSI-approved",
    selfHost: "Symfony, PHP",
    freeLimits: "Hosted: 3 clients, 5 invoices a month. Self-hosted: none",
    paidFrom: "Solo $9/mo",
    hosted: "Free plan; Solo $9/mo",
    recurring: true,
    lastRelease: "3.1.4, Dec 2026",
    site: "solidinvoice.co",
    repo: "SolidInvoice/SolidInvoice",
    lead: "SolidInvoice is MIT-licensed invoicing built around quotes: you send a quote, turn it into an invoice and take payment online. You can self-host it for free or pay for hosting.",
    good: [
      "MIT license, free to self-host",
      "Hosted plans, including a free one",
      "Active: 3.1.4 came out in December 2026",
    ],
    missing: [
      "The free hosted plan is small: 3 clients, 5 invoices a month",
      "A smaller community than Invoice Ninja",
    ],
    pricing:
      "Self-hosting is free. The hosted free plan allows 3 active clients and 5 invoices a month; Solo is $9 a month or $90 a year.",
  },
] as const satisfies readonly ComparedTool[];

export type ComparedToolId = (typeof COMPARED_TOOLS)[number]["id"];

/** The order the page shows the tools in, table and write-ups alike: ours first, then A to Z. */
export function getDisplayOrder() {
  return [...COMPARED_TOOLS].sort((a, b) => {
    return Number(b.ours) - Number(a.ours);
  });
}

/** The answer box under the byline: one sentence on what open source means here, then {@link SHORT_ANSWER_PICKS}. */
export const SHORT_ANSWER_INTRO =
  "Open source invoicing software publishes its code, so you can read it, change it and self-host it. Pick by the job:";

/**
 * The answer box's pick-by-job rows: what a reader needs, the tools to start with, and a
 * note where the pick has a catch. AI answers and featured snippets lift these, so each
 * row has to stand on its own.
 */
export const SHORT_ANSWER_PICKS = [
  {
    need: "One invoice today, no account",
    toolIds: ["easyinvoicepdf", "invoify"],
    note: "Browser tools, nothing to install",
  },
  {
    need: "Billing on your own server",
    toolIds: ["invoiceshelf", "invoiceplane"],
    note: null,
  },
  {
    need: "Client portal and online payments",
    toolIds: ["invoice-ninja"],
    note: "Most features, but source-available rather than open source",
  },
] as const satisfies readonly {
  need: string;
  toolIds: readonly ComparedToolId[];
  note: string | null;
}[];

export const FINDINGS = [
  "Six of the eight use an OSI-approved open source license. Invoice Ninja (Elastic 2.0) and Akaunting (BSL 1.1) publish their code under licenses that restrict some uses.",
  "Free hosted plans have caps: 5 clients on Invoice Ninja, and 3 clients and 5 invoices a month on SolidInvoice. Self-hosted Akaunting stops at 1,000 invoices.",
  "Crater hasn't had a release since March 2022. InvoiceShelf, a fork of it, still ships.",
  "EasyInvoicePDF and Invoify need no server and no account. Neither does recurring invoices or payment tracking.",
] as const;

export const METHOD = [
  `We read each project's LICENSE file and latest GitHub release on ${CHECKED_ON}.`,
  "We copied the free-plan limits and prices from each vendor's pricing page the same day.",
  "We didn't install all eight for this update. Where a line is our opinion, such as how an interface looks, it says so.",
  "We left out tools built for other jobs; they're listed near the end.",
] as const;

export const HOW_TO_CHOOSE = [
  {
    question: "Do you want to run a server?",
    answer:
      "If not, use a browser tool (EasyInvoicePDF, Invoify) or a hosted plan (Invoice Ninja, SolidInvoice, Akaunting Cloud). Self-hosting InvoiceShelf, InvoicePlane or Crater means a PHP server and a database, and keeping both updated and backed up.",
  },
  {
    question: "Which license can you accept?",
    answer:
      "MIT and AGPL-3.0 let you run and change the code with no limits on use. AGPL-3.0 also asks you to share your changes if you offer the app to others over a network. Elastic 2.0 (Invoice Ninja) and BSL 1.1 (Akaunting) publish the code but restrict some uses, such as selling it as a hosted service.",
  },
  {
    question: "How many clients and invoices do you have?",
    answer:
      "The free hosted plans are capped: 5 clients on Invoice Ninja, and 3 clients and 5 invoices a month on SolidInvoice. Self-hosted and browser tools have no caps, except self-hosted Akaunting at 1,000 invoices.",
  },
  {
    question: "Do you need reminders and online payments?",
    answer:
      "Then you need a billing system, not a PDF maker. Invoice Ninja does the most, and SolidInvoice also takes payments online. InvoiceShelf sends recurring invoices and tracks payments, but customers can't pay through it. EasyInvoicePDF and Invoify only make the PDF.",
  },
] as const;

/** "Which one to pick": one row per job, in the order a reader's needs grow. */
export const PICK_BY_JOB = [
  { job: "One invoice today, no account", toolId: "easyinvoicepdf" },
  { job: "A browser invoice under MIT", toolId: "invoify" },
  { job: "Self-hosted and maintained", toolId: "invoiceshelf" },
  { job: "Self-hosted on cheap PHP hosting", toolId: "invoiceplane" },
  { job: "Billing with a client portal", toolId: "invoice-ninja" },
  { job: "Quotes first, hosted or not", toolId: "solidinvoice" },
  { job: "Invoices inside your accounting", toolId: "akaunting" },
  { job: "You already run it", toolId: "crater" },
] as const satisfies readonly { job: string; toolId: ComparedToolId }[];

export const LEFT_OUT = [
  {
    name: "Invoicerr",
    reason:
      "A newer self-hosted app for freelancers under AGPL-3.0, with quotes, invoices, payment tracking and signatures. It started in 2025, so it has a shorter track record than the eight.",
  },
  {
    name: "Invoiso",
    reason:
      "An MIT-licensed desktop app for Windows, Linux and macOS that runs offline. It's not a web app, so it sits outside this comparison.",
  },
  {
    name: "Kill Bill",
    reason:
      "Subscription and usage billing for software companies, not invoicing for freelancers.",
  },
  {
    name: "FOSSBilling",
    reason: "Billing and client management for web-hosting businesses.",
  },
  {
    name: "Odoo and Dolibarr",
    reason: "Business suites where invoicing is one module of many.",
  },
] as const;

export const OPEN_SOURCE_INVOICING_FAQ = [
  {
    question: "What is the best open source invoicing software?",
    answer:
      "It depends on the job. InvoiceShelf and InvoicePlane are the strongest fully open source apps to self-host. Invoice Ninja has the most features but is source-available. EasyInvoicePDF and Invoify make a single invoice in the browser with no account.",
  },
  {
    question:
      "Is there free open source invoicing software without an account?",
    answer:
      "Yes. EasyInvoicePDF and Invoify both run in the browser with no sign-up. EasyInvoicePDF keeps the invoice data on your device.",
  },
  {
    question: "Is Invoice Ninja open source?",
    answer:
      "Its code is public, but version 5 uses the Elastic License 2.0, which is source-available rather than an OSI-approved open source license. Its hosted free plan covers 5 clients.",
  },
  {
    question: "Is Akaunting free?",
    answer:
      "Self-hosted Akaunting is free for one company, one user plus an accountant, and up to 1,000 invoices. Past that you need a paid plan; the cloud version starts at $12 a month.",
  },
  {
    question: "Is Crater still maintained?",
    answer:
      "Crater's last release was 6.0.6 in March 2022. InvoiceShelf is a fork of Crater with regular releases, and the usual choice for a new install.",
  },
  {
    question: "What's the difference between open source and source-available?",
    answer:
      "OSI-approved open source licenses, such as MIT and AGPL-3.0, let anyone use, change and share the code for any purpose. Source-available licenses, such as Elastic 2.0 and BSL 1.1, publish the code but limit some uses.",
  },
  {
    question: "Does EasyInvoicePDF add a watermark?",
    answer:
      'No watermark across the invoice. There is only a small footer credit: "Created with easyinvoicepdf.com".',
  },
] as const;

export const OPEN_SOURCE_INVOICING_RELATED = [
  {
    href: "/open-source-invoice-generator",
    title: "Open source invoice generator",
    description: "Read or self-host EasyInvoicePDF's code.",
  },
  {
    href: "/invoice-generator-no-login",
    title: "Invoice generator, no login",
    description: "Open the page and start typing.",
  },
  {
    href: "/invoice-template-pdf",
    title: "Free invoice template PDF",
    description: "Blank and filled-in PDFs, A4 or Letter.",
  },
] as const;

export const OPEN_SOURCE_INVOICING_AUTHOR = {
  name: "Vlad Sazonau",
  role: "Founder of EasyInvoicePDF",
  href: "/founder",
  /** Where "Suggest a correction" under the article writes to. */
  email: "vlad@mail.easyinvoicepdf.com",
} as const;

export const OPEN_SOURCE_INVOICING_METADATA = {
  /** The `<title>`; the visible H1 is {@link OPEN_SOURCE_INVOICING_HEADLINE}. */
  title: "Open Source Invoicing Software: 8 Free and Self-Hosted Tools (2026)",
  description:
    "Akaunting, Crater, EasyInvoicePDF, Invoice Ninja, InvoicePlane, InvoiceShelf, Invoify and SolidInvoice compared on license, free limits, hosting price and features.",
  keywords:
    "open source invoicing software, open source invoice software, open source invoice app, self-hosted invoicing, invoice ninja alternative, invoiceshelf vs crater",
} as const;

export const OPEN_SOURCE_INVOICING_HEADLINE =
  "The 8 best open source invoicing software tools in 2026";

export const OPEN_SOURCE_INVOICING_DEK =
  "From a PDF maker that runs in your browser to billing systems you host yourself: the license, the free limits and the latest release of each.";

/**
 * The pages the facts came from, for "Sources" at the end: each tool's GitHub repository
 * (license and releases) and its own site (hosted plan and prices), ours first, then A to Z.
 */
export function getSources() {
  return getDisplayOrder().flatMap((tool) => {
    const repository = {
      title: `${tool.name}: license and releases`,
      url: `https://github.com/${tool.repo}`,
      publisher: "GitHub",
    };

    // Crater's site is its repository, so it gets one entry
    if (tool.site.startsWith("github.com/")) {
      return [repository];
    }

    return [
      repository,
      {
        title: `${tool.name}: website and pricing`,
        url: `https://${tool.site}`,
        publisher: tool.site,
      },
    ];
  });
}

/** The tool with this id. Every id in this file names one, so this never misses. */
export function getComparedTool(id: ComparedToolId) {
  const tool = COMPARED_TOOLS.find((candidate) => {
    return candidate.id === id;
  });

  if (!tool) {
    throw new Error(`[getComparedTool] no tool with id ${id}`);
  }

  return tool;
}
