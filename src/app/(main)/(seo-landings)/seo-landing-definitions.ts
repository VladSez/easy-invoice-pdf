import type { RoughAnnotationType } from "@/components/rough-annotation";
import {
  VIDEO_DEMO_HERO_YOUTUBE_URL,
  VIDEO_LIVE_PREVIEW_YOUTUBE_URL,
  VIDEO_MULTI_LANGUAGE_YOUTUBE_URL,
  VIDEO_NORDIC_INVOICE_YOUTUBE_URL,
} from "@/config";
import { GOOGLE_INVOICE_TEMPLATE_COPY_HREFS } from "@/lib/office-invoice-templates/google-invoice-template-files";
import { OFFICE_INVOICE_TEMPLATE_HREFS } from "@/lib/office-invoice-templates/office-invoice-template-variants";
import { STRIPE_TEMPLATE_PATHNAME } from "@/utils/invoice-app-url";

import type {
  SeoStoryFeatureArt,
  SeoStoryHeroFileArt,
  SeoStoryHeroScene,
  SeoStoryStepArt,
} from "./components/story-art/story-art-registry";
import { BLANK_INVOICE_PDF_HREFS } from "./invoice-template-pdf/blank-invoice-pdf-hrefs";
import { SAMPLE_INVOICE_PDF_HREFS } from "./invoice-template-pdf/sample-invoice-pdf-hrefs";

export const SEO_LANDING_SLUGS = [
  "invoice-generator-no-login",
  "open-source-invoice-generator",
  "stripe-invoice-alternative",
  "invoice-template-pdf",
  "multi-language-invoice-generator",
  "swedish-invoice-generator",
  "norwegian-invoice-generator",
  "spanish-invoice-generator",
  "german-invoice-generator",
  "contractor-invoice-template",
  "freelance-invoice-template",
  "proforma-invoice-generator",
  "export-invoice-format",
  "uk-invoice-template",
  "us-invoice-template",
  "invoice-template-excel",
  "invoice-template-word",
  "invoice-template-google-docs",
] as const;

export type SeoLandingSlug = (typeof SEO_LANDING_SLUGS)[number];

interface SeoFaqItem {
  question: string;
  answer: string;
}

/**
 * One landing page, told as a short story by `SeoStoryLanding`: a hero with a drawn scene
 * of the app, a few illustrated steps, the page's own section, the demo clip, related
 * pages and an open FAQ.
 */
export interface SeoLandingDefinition {
  slug: SeoLandingSlug;
  metadata: {
    title: string;
    description: string;
    keywords: string;
    /**
     * The Open Graph locale, e.g. `en_GB` for a page written for UK readers. Defaults to
     * `en_US`.
     */
    ogLocale?: string;
  };
  hero: SeoLandingHero;
  story: SeoLandingStory;
  faq: SeoFaqItem[];
  /**
   * Other landings this one links to, in a block under the FAQ.
   *
   * Before this the landings reached each other only through the footer list, which
   * search engines weigh less than links in the body. Pick pages a reader of this one
   * plausibly needs next, not a fixed set.
   */
  relatedSlugs: readonly SeoLandingSlug[];
}

/**
 * Files to download straight from a hero, under the CTA. For queries where the searcher
 * wants a file rather than a tool ("invoice template pdf").
 */
export interface SeoLandingHeroDownloads {
  /** Lead-in before the links, e.g. "Prefer a blank PDF?" */
  label: string;
  files: SeoLandingFile[];
}

/**
 * The files offered as buttons in the hero, ahead of the CTA, on a landing whose
 * searchers came for the file ("invoice template excel").
 */
export interface SeoLandingHeroFileButtons {
  files: SeoLandingFile[];
  /** One line under the buttons: the format ("Excel .xlsx"), or what a button opens. */
  note: string;
  /** The same template in a sibling format, as a line of links under the note. */
  alternative?: SeoLandingHeroDownloads;
}

export interface SeoLandingFile {
  /** e.g. "Download for the UK" */
  label: string;
  href: string;
  /**
   * Set on a Google file: its name in analytics. The link then opens Google's "Make a
   * copy" page in a new tab instead of downloading.
   */
  googleCopyName?: string;
}

/**
 * A landing's hero. Its art is a drawn scene of the app rather than an image, and the
 * demo clip plays further down, under the steps.
 */
interface SeoLandingHero {
  h1: string;
  /** A hand-drawn mark on one phrase of `h1`, drawn first. */
  h1Mark?: SeoStoryMark;
  subheading: string;
  ctaLabel: string;
  ctaHref: string;
  /**
   * What the drawn app window shows under its header. Defaults to `invoice-form`, the
   * form beside its PDF. Each page's scenes live in its own module under
   * `components/story-art/`.
   */
  scene?: SeoStoryHeroScene;
  /** Files to download under the CTAs, one line each (e.g. blank PDFs, then a sample). */
  downloads?: SeoLandingHeroDownloads[];
  /**
   * Files as buttons above the CTA, which then becomes the alternative to them. For pages
   * that rank for a file format rather than the tool.
   */
  fileButtons?: SeoLandingHeroFileButtons;
  /** A line under the CTA pointing to a sibling landing, e.g. the other file format. */
  crossLink?: { lead: string; label: string; href: `/${string}` };
  /**
   * A drawing of a file, from the page's art module, shown instead of the app window.
   * Overrides `scene`.
   */
  fileArt?: SeoStoryHeroFileArt;
  heroVideo: SeoLandingHeroVideo;
}

/** A rough-notation mark on one phrase of a story landing's hero or section headings. */
interface SeoStoryMark {
  /**
   * Text to annotate, matched exactly.
   *
   * The mark's SVG is inserted before a highlight and after any other mark, and counts as
   * a word break in the text's accessible name. So a highlight's phrase must follow a
   * space or open the text, and any other phrase must precede a space or end it
   * (`seo-landing-h1-marks.test.ts` checks both).
   */
  phrase: string;
  type: Extract<
    RoughAnnotationType,
    "box" | "bracket" | "circle" | "highlight" | "underline"
  >;
  /** Any CSS colour; highlights sit behind the text, so keep them light. */
  color: string;
}

/** The copy of a story landing beyond its hero, top to bottom. */
interface SeoLandingStory {
  /** The hero's second button, which scrolls down to the steps. */
  secondaryCtaLabel: string;
  /**
   * Short facts in one line under the hero scene. The live GitHub star count is put in
   * front of them.
   */
  proofPoints: string[];
  steps: SeoStoryHeading & { items: SeoStoryStep[] };
  /**
   * The card right after the steps, which asks readers who have just seen the whole flow
   * to try it.
   */
  stepsCta: SeoStoryHeading;
  /**
   * The page's own section, after the steps CTA and before the clip: whatever this page
   * needs that the steps don't cover, such as a comparison or a grid of languages. The
   * heading and lead are here; the body is a drawing from the page's art module.
   */
  feature?: SeoStoryHeading & { art: SeoStoryFeatureArt };
  /** Copy beside the demo clip, which is `hero.heroVideo`. */
  video: SeoStoryHeading;
  related: Omit<SeoStoryHeading, "lead"> & {
    /** One card per entry of `relatedSlugs`, in the same order. */
    cards: readonly SeoStoryRelatedCard[];
  };
  faq: SeoStoryHeading;
  closing: SeoStoryHeading;
}

/** A story section's title and the line under it. */
interface SeoStoryHeading {
  heading: string;
  /** A hand-drawn mark on one phrase of `heading`, drawn when the section scrolls in. */
  headingMark?: SeoStoryMark;
  lead: string;
}

interface SeoStoryStep {
  /** The short label above the step's title, e.g. "No sign up". */
  label: string;
  title: string;
  body: string;
  /**
   * Which drawing of the app sits beside the step, from the page's module under
   * `components/story-art/`.
   */
  art: SeoStoryStepArt;
}

interface SeoStoryRelatedCard {
  slug: SeoLandingSlug;
  /** Small label above the title, e.g. "Template". */
  eyebrow: string;
  title: string;
  description: string;
}

/**
 * The landing's demo clip, played under the steps.
 *
 * Every field is here because Google's video rich results need it: the landing's
 * JSON-LD graph turns this into a `VideoObject`, and a clip embedded in an iframe is
 * otherwise invisible to both search engines and answer engines.
 */
export interface SeoLandingHeroVideo {
  /**
   * `https://www.youtube.com/embed/<id>`, what the iframe loads and what the
   * `VideoObject` declares. There is no `contentUrl` alongside it: that property is
   * for the video file's own bytes, which YouTube never hands out.
   */
  embedUrl: string;
  /** The video's own title, as published. */
  title: string;
  /** One sentence on what the clip shows. */
  description: string;
  /** Publication timestamp, ISO 8601. Required for video rich results. */
  uploadDate: string;
  /**
   * Poster frame, e.g. `https://i.ytimg.com/vi/<id>/maxresdefault.jpg`. Spelled out
   * rather than derived from {@link SeoLandingHeroVideo.embedUrl}: it must name the same
   * video id.
   */
  thumbnailUrl: string;
}

/** The invoice app, opened on the visitor's last used template (default for new visitors). */
const APP_HREF = "/";

/**
 * The related landings on `/spanish-invoice-generator`, as cards. Its `relatedSlugs`
 * are read off this list, so the two cannot disagree.
 */
const SPANISH_RELATED_CARDS = [
  {
    slug: "german-invoice-generator",
    eyebrow: "German",
    title: "Invoice in German (Rechnung)",
    description: "MwSt. wording and German labels.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Hours, rates and a clear total.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/swedish-invoice-generator`, as cards. Its `relatedSlugs`
 * are read off this list, so the two cannot disagree.
 */
const SWEDISH_RELATED_CARDS = [
  {
    slug: "norwegian-invoice-generator",
    eyebrow: "Norwegian",
    title: "Norwegian invoice in NOK",
    description: "MVA wording and Bokmål labels.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Hours, rates and a clear total.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/norwegian-invoice-generator`, as cards. Its `relatedSlugs`
 * are read off this list, so the two cannot disagree.
 */
const NORWEGIAN_RELATED_CARDS = [
  {
    slug: "swedish-invoice-generator",
    eyebrow: "Swedish",
    title: "Swedish invoice in SEK",
    description: "Moms wording and Swedish labels.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Hours, rates and a clear total.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/stripe-invoice-alternative`, as cards. Its `relatedSlugs`
 * are read off this list, so the two cannot disagree.
 */
const STRIPE_ALTERNATIVE_RELATED_CARDS = [
  {
    slug: "invoice-template-pdf",
    eyebrow: "Template",
    title: "Blank invoice template PDF",
    description: "Fill it in online, or print a blank one.",
  },
  {
    slug: "invoice-generator-no-login",
    eyebrow: "No login",
    title: "Invoice generator, no login",
    description: "Open the page and start typing.",
  },
  {
    slug: "proforma-invoice-generator",
    eyebrow: "Proforma",
    title: "Proforma invoice",
    description: "An estimate before the sale.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/invoice-generator-no-login`, as cards. Its `relatedSlugs`
 * are read off this list, so the two cannot disagree.
 */
const NO_LOGIN_RELATED_CARDS = [
  {
    slug: "stripe-invoice-alternative",
    eyebrow: "Template",
    title: "Stripe-style invoice",
    description: "A layout your clients already know.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "open-source-invoice-generator",
    eyebrow: "Open source",
    title: "Read or self-host the code",
    description: "AGPL-3.0 on GitHub.",
  },
  {
    slug: "invoice-template-pdf",
    eyebrow: "Download",
    title: "Blank invoice template PDF",
    description: "A4 or Letter, to print and fill in.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Hours, rates and a clear total.",
  },
  {
    slug: "proforma-invoice-generator",
    eyebrow: "Before the work",
    title: "Proforma invoice",
    description: "Quote the job before you bill it.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/export-invoice-format`, as cards. Its `relatedSlugs` are read
 * off this list, so the two cannot disagree.
 */
const EXPORT_INVOICE_RELATED_CARDS = [
  {
    slug: "proforma-invoice-generator",
    eyebrow: "Before the work",
    title: "Proforma invoice",
    description: "Quote the job before you bill it.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Hours, rates and a clear total.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "For a client who doesn't read English.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/open-source-invoice-generator`, as cards. Its
 * `relatedSlugs` are read off this list, so the two cannot disagree.
 */
const OPEN_SOURCE_RELATED_CARDS = [
  {
    slug: "invoice-generator-no-login",
    eyebrow: "No account",
    title: "Invoice generator, no login",
    description: "Open the page and start typing.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "stripe-invoice-alternative",
    eyebrow: "Template",
    title: "Stripe-style invoice",
    description: "A layout your clients already know.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/german-invoice-generator`, as cards. Its `relatedSlugs` are
 * read off this list, so the two cannot disagree.
 */
const GERMAN_RELATED_CARDS = [
  {
    slug: "spanish-invoice-generator",
    eyebrow: "Spanish",
    title: "Invoice in Spanish (Factura)",
    description: "IVA wording and Spanish labels.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Hours, rates and a clear total.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/multi-language-invoice-generator`, as cards. Its
 * `relatedSlugs` are read off this list, so the two cannot disagree.
 */
const MULTI_LANGUAGE_RELATED_CARDS = [
  {
    slug: "spanish-invoice-generator",
    eyebrow: "Spanish",
    title: "Factura in Spanish",
    description: "IVA, NIF/CIF and the total in Spanish words.",
  },
  {
    slug: "german-invoice-generator",
    eyebrow: "German",
    title: "Rechnung in German",
    description: "MwSt., USt-IdNr and German date style.",
  },
  {
    slug: "swedish-invoice-generator",
    eyebrow: "Swedish",
    title: "Faktura in Swedish",
    description: "Moms and SEK, with the total as one word.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * "W-9" with a non-breaking hyphen, so a heading never wraps it as "W-" / "9". Built
 * from its codepoint because oxfmt rewrites escapes, and the character itself looks like
 * a plain hyphen in the source.
 */
const W_9 = `W${String.fromCodePoint(0x20_11)}9`;

/**
 * A krona amount as the Stripe-style template prints it, with non-breaking spaces so a
 * line never breaks inside it. Built from codepoints for the same reason as `W_9`.
 */
const SEK_EXAMPLE = `1${String.fromCodePoint(0x00_a0)}234,56${String.fromCodePoint(0x00_a0)}kr`;

/**
 * The related landings on each template landing, as cards. Each landing's
 * `relatedSlugs` is read off its list, so the two cannot disagree.
 */
const INVOICE_TEMPLATE_PDF_RELATED_CARDS = [
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Projects, retainers and hours.",
  },
  {
    slug: "invoice-template-google-docs",
    eyebrow: "Google",
    title: "Invoice template for Google Docs",
    description: "Copy a Doc or a Sheet to your Drive.",
  },
  {
    slug: "proforma-invoice-generator",
    eyebrow: "Before the sale",
    title: "Proforma invoice template",
    description: "Quote the job before you bill it.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

const CONTRACTOR_RELATED_CARDS = [
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Clients abroad, any currency.",
  },
  {
    slug: "invoice-template-pdf",
    eyebrow: "Download",
    title: "Blank invoice template PDF",
    description: "A4 or Letter, to print and fill in.",
  },
  {
    slug: "invoice-generator-no-login",
    eyebrow: "No sign up",
    title: "Invoice generator, no login",
    description: "Open the page and start typing.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

const FREELANCE_RELATED_CARDS = [
  {
    slug: "contractor-invoice-template",
    eyebrow: "Contractors",
    title: "Contractor invoice template",
    description: "Hours × rate, in US dollars.",
  },
  {
    slug: "multi-language-invoice-generator",
    eyebrow: "Languages",
    title: "Invoices in 13 languages",
    description: "Pick the language and currency separately.",
  },
  {
    slug: "export-invoice-format",
    eyebrow: "India",
    title: "Export invoice format",
    description: "Bill a client abroad with an LUT.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

const PROFORMA_RELATED_CARDS = [
  {
    slug: "export-invoice-format",
    eyebrow: "Exports",
    title: "Export invoice format",
    description: "Bill a client abroad with an LUT.",
  },
  {
    slug: "invoice-template-pdf",
    eyebrow: "Download",
    title: "Blank invoice template PDF",
    description: "A4 or Letter, to print and fill in.",
  },
  {
    slug: "stripe-invoice-alternative",
    eyebrow: "Template",
    title: "Stripe-style invoice",
    description: "A layout your clients already know.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/uk-invoice-template`, as cards. Its `relatedSlugs` are read
 * off this list, so the two cannot disagree.
 */
const UK_RELATED_CARDS = [
  {
    slug: "us-invoice-template",
    eyebrow: "United States",
    title: "US invoice template",
    description: "Dollars, US dates and sales tax.",
  },
  {
    slug: "freelance-invoice-template",
    eyebrow: "Freelancers",
    title: "Freelance invoice template",
    description: "Projects, retainers and hours.",
  },
  {
    slug: "invoice-template-pdf",
    eyebrow: "Download",
    title: "Blank invoice template PDF",
    description: "A4 or Letter, to print and fill in.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/us-invoice-template`, as cards. Its `relatedSlugs` are read
 * off this list, so the two cannot disagree.
 */
const US_RELATED_CARDS = [
  {
    slug: "uk-invoice-template",
    eyebrow: "United Kingdom",
    title: "UK invoice template",
    description: "Pounds, UK dates and VAT.",
  },
  {
    slug: "contractor-invoice-template",
    eyebrow: "Contractors",
    title: "Contractor invoice template",
    description: "Hours × rate, and the 1099 question.",
  },
  {
    slug: "export-invoice-format",
    eyebrow: "India",
    title: "Export invoice format",
    description: "Bill a client abroad with an LUT.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/invoice-template-excel`, as cards. Its `relatedSlugs` are
 * read off this list, so the two cannot disagree.
 */
const EXCEL_RELATED_CARDS = [
  {
    slug: "invoice-template-word",
    eyebrow: ".docx",
    title: "Invoice template for Word",
    description: "A .docx to type into and print.",
  },
  {
    slug: "invoice-template-google-docs",
    eyebrow: "Google",
    title: "Invoice template for Google Docs",
    description: "Copy a Doc or a Sheet to your Drive.",
  },
  {
    slug: "invoice-template-pdf",
    eyebrow: "PDF",
    title: "Blank invoice template PDF",
    description: "A4 or Letter, to print and fill in.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/invoice-template-word`, as cards. Its `relatedSlugs` are
 * read off this list, so the two cannot disagree.
 */
const WORD_RELATED_CARDS = [
  {
    slug: "invoice-template-excel",
    eyebrow: ".xlsx",
    title: "Invoice template for Excel",
    description: "A spreadsheet that adds up the tax.",
  },
  {
    slug: "invoice-template-google-docs",
    eyebrow: "Google",
    title: "Invoice template for Google Docs",
    description: "Copy a Doc or a Sheet to your Drive.",
  },
  {
    slug: "invoice-template-pdf",
    eyebrow: "PDF",
    title: "Blank invoice template PDF",
    description: "A4 or Letter, to print and fill in.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

/**
 * The related landings on `/invoice-template-google-docs`, as cards. Its `relatedSlugs`
 * are read off this list, so the two cannot disagree.
 */
const GOOGLE_DOCS_RELATED_CARDS = [
  {
    slug: "invoice-template-word",
    eyebrow: ".docx",
    title: "Invoice template for Word",
    description: "A .docx to type into and print.",
  },
  {
    slug: "invoice-template-excel",
    eyebrow: ".xlsx",
    title: "Invoice template for Excel",
    description: "A spreadsheet that adds up the tax.",
  },
  {
    slug: "us-invoice-template",
    eyebrow: "United States",
    title: "US invoice template",
    description: "Dollars, US dates and sales tax.",
  },
] as const satisfies readonly SeoStoryRelatedCard[];

export const SEO_LANDING_DEFINITIONS = {
  "invoice-generator-no-login": {
    slug: "invoice-generator-no-login",
    metadata: {
      title: "Free Invoice Generator, No Sign Up - Download as PDF",
      description:
        "Fill in a free invoice and download it as a PDF. No sign up, no login, no app to install and no card. It runs in your browser, so your data stays with you.",
      keywords:
        "free invoice generator no sign up, free invoice template no sign up, invoice generator online free without login, free invoice maker no subscription, invoice generator, free invoice generator, invoice generator tool, invoice maker, invoice builder, create invoice free, free bill generator, invoice generator no login, no signup invoice maker, free invoice forms, bill template, browser invoice generator, ad-free invoice generator",
    },
    hero: {
      h1: "Free invoice generator. No sign up, no login.",
      // yellow-300
      h1Mark: { phrase: "Free", type: "circle", color: "rgb(253 224 71)" },
      subheading:
        "EasyInvoicePDF is a free invoice generator with no sign-up: fill in the form, watch the PDF update next to it, and download. Your invoice is made in your browser and never uploaded.",
      ctaLabel: "Create an invoice",
      // blue-500, the same as the steps heading's underline
      ctaHref: APP_HREF,
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: ["13 languages", "122 currencies"],
      steps: {
        heading: "From empty form to finished PDF in about a minute",
        // blue-500
        headingMark: {
          phrase: "about a minute",
          type: "underline",
          color: "rgb(59 130 246)",
        },
        lead: "There's no account to make first. This is the whole process.",
        items: [
          {
            label: "No sign up",
            title: "Open the page and start typing",
            body: "No signup form, no confirmation email, no trial. A blank invoice is already there, numbered and dated.",
            art: "blank-invoice",
          },
          {
            label: "Live preview",
            title: "See every change in the PDF",
            body: "Totals and VAT add up as you type. The preview next to the form is the exact file you'll download.",
            art: "live-preview",
          },
          {
            label: "Download or share",
            title: "Download the PDF, or send a link",
            body: "Attach the PDF to an email from your own inbox, or copy a link that opens the same invoice in your client's browser.",
            art: "download-or-share",
          },
          {
            label: "Private by design",
            title: "Your invoice never leaves your browser",
            body: "The PDF is made on your device, and your draft is saved in this browser, not on a server. No account is needed because there's nothing to store.",
            art: "privacy-facts",
          },
        ],
      },
      stepsCta: {
        heading: "Your turn. It takes about a minute.",
        // yellow-300, which also reads on the card's near-black
        headingMark: {
          phrase: "Your turn.",
          type: "box",
          color: "rgb(253 224 71)",
        },
        lead: "No sign up, no login. Your invoice stays in your browser.",
      },
      video: {
        heading: "Full demo: an invoice with no sign-up",
        // rose-300
        headingMark: {
          phrase: "Full demo",
          type: "highlight",
          color: "rgb(253 164 175)",
        },
        lead: "A whole invoice, filled in and downloaded, with no account.",
      },
      related: {
        heading: "More you can do with it",
        // emerald-500
        headingMark: {
          phrase: "More",
          type: "circle",
          color: "rgb(16 185 129)",
        },
        cards: NO_LOGIN_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about invoicing without an account",
        // blue-500
        headingMark: {
          phrase: "without an account",
          type: "bracket",
          color: "rgb(59 130 246)",
        },
        lead: "What's free, where your data goes, and what it doesn't do.",
      },
      closing: {
        heading: "Make your invoice now, no login",
        // yellow-300
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(253 224 71)",
        },
        lead: "No signup. Free and open source.",
      },
    },
    relatedSlugs: NO_LOGIN_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Do I need to create an account?",
        answer:
          "No. Open the app and the form is already there. No email, no password, no credit card.",
      },
      {
        question: "Is it really free?",
        answer:
          "Yes. There's no paywall, no premium tier, no subscription and no card on file. The code is open source on GitHub under AGPL-3.0.",
      },
      {
        question: "How do I create a free invoice?",
        answer:
          "Open the app, fill in who is billing whom, add your line items and press Download PDF. Totals and tax calculate themselves, and a typical invoice takes about a minute.",
      },
      {
        question: "Is there a free invoice template with no sign up?",
        answer:
          "Yes. The app is a fill-in invoice template: open it and start typing, with no account first. If you'd rather print a blank invoice and fill it in by hand, the invoice template PDF page has one in A4 and US Letter.",
      },
      {
        question: "What should a free no-sign-up invoice generator give you?",
        answer:
          "The finished PDF without an account, a paywall or a trial that ends. Check for a watermark too: here there is none across the invoice, only a small credit line in the footer. And check where your data goes: this one keeps it in your browser.",
      },
      {
        question: "Where does my invoice data go?",
        answer:
          "Nowhere. The form and the PDF both run in your browser, and your draft is kept in this browser so it survives a refresh.",
      },
      {
        question: "Does the invoice maker work on a phone?",
        answer:
          "Yes. It runs in any modern mobile browser with no app to install, and you can check the PDF before you download it.",
      },
      {
        question: "Can I put my logo on the invoice?",
        answer:
          "Yes. Upload a JPEG, PNG or WebP up to 3MB. It appears on both templates and stays in your browser.",
      },
      {
        question: "Can I call the tax VAT or GST?",
        answer:
          "Yes. Rename the tax label to VAT, GST, Sales Tax or whatever applies to you. Pick from two templates, a plain one and a Stripe-style one, and the total is also written out in words.",
      },
      {
        question: "How do I send the invoice to my client?",
        answer:
          "Download the PDF and attach it to an email, or copy a share link. The link holds the whole invoice in the URL, so your client opens the same invoice without an account.",
      },
      {
        question: "How is this different from QuickBooks, Zoho or Wave?",
        answer:
          "Those are accounting platforms with a subscription: they track, reconcile and file. Use this when the invoice is the whole task, and keep the accounting suite for the books.",
      },
      {
        question: "Can I use it to write a receipt?",
        answer:
          "It makes invoices. Set the Paid field to the full amount and the invoice reads as a record of payment. There's no separate receipt document.",
      },
      {
        question: "Does it have ads?",
        answer: "No. There are no ads anywhere on the site.",
      },
    ],
  },
  "open-source-invoice-generator": {
    slug: "open-source-invoice-generator",
    metadata: {
      title: "Open Source Invoice Generator - Free, Self-Hostable",
      description:
        "A free invoice generator you can read, fork and self-host. AGPL-3.0 on GitHub, the PDF is rendered in your browser, and there is no account to make.",
      keywords:
        "open source invoice generator, free invoice software github, self-hosted invoice PDF, AGPL invoice tool, invoice generator, invoice builder, customizable invoice template, open source billing software, ad-free invoice generator",
    },
    hero: {
      h1: "Free, open-source invoice generator you can self-host",
      // emerald-500
      h1Mark: {
        phrase: "open-source",
        type: "underline",
        color: "rgb(16 185 129)",
      },
      subheading:
        "EasyInvoicePDF is a free, open-source invoice generator, on GitHub under AGPL-3.0. Use the hosted copy or run your own. Either way the PDF is made in your browser, with no account.",
      ctaLabel: "Create an invoice",
      ctaHref: APP_HREF,
      scene: "open-source-repo",
      heroVideo: {
        embedUrl: VIDEO_LIVE_PREVIEW_YOUTUBE_URL,
        title: "EasyInvoicePDF: Live PDF Preview #invoice #oss #freelancelife",
        description:
          "The PDF preview updating as the invoice form is filled in, rendered in the browser.",
        uploadDate: "2026-09-08T15:54:32-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/pWkb_JcKouU/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See what's open",
      proofPoints: [
        "AGPL-3.0",
        "Next.js + TypeScript",
        "13 languages",
        "122 currencies",
      ],
      steps: {
        heading: "Open code, from the schema to the PDF",
        // emerald-200
        headingMark: {
          phrase: "Open code,",
          type: "highlight",
          color: "rgb(167 243 208)",
        },
        lead: "You can read the code that builds your invoice, change it, and run it yourself.",
        items: [
          {
            label: "Read the code",
            title: "See exactly what ends up in your PDF",
            body: "The invoice is one Zod schema, and the form, the templates and share links all derive from it. The rendering code is in the repository, not behind a server.",
            art: "open-source-code",
          },
          {
            label: "Change the template",
            title: "Templates are React components",
            body: "Renaming a column is a one-line change, and changing a font weight or reordering the totals is an edit to JSX. Fork it when the default layout is wrong for your market.",
            art: "open-source-template",
          },
          {
            label: "Host it yourself",
            title: "Run your own copy with a few commands",
            body: "Clone it, install with pnpm, and deploy anywhere Next.js runs. The invoice editor needs no external services, and your copy still builds if this project stops.",
            art: "open-source-self-host",
          },
          {
            label: "Private by design",
            title: "A privacy claim you can check",
            body: "The PDF is made with react-pdf in your browser, not on a server. You don't have to take a promise on trust: the code that proves it is public.",
            art: "open-source-privacy",
          },
        ],
      },
      stepsCta: {
        heading: "Try the hosted copy first",
        // emerald-500, which also reads on the card's near-black
        headingMark: {
          phrase: "first",
          type: "box",
          color: "rgb(16 185 129)",
        },
        lead: "Same code as your own would run. No account, nothing uploaded.",
      },
      feature: {
        heading: "Open source vs closed invoicing tools",
        lead: "Most invoicing tools are closed products with an export button. This is what changes when the code is public.",
        art: "open-source-comparison",
      },
      video: {
        heading: "Live PDF preview",
        // emerald-500
        headingMark: {
          phrase: "Live PDF preview",
          type: "underline",
          color: "rgb(16 185 129)",
        },
        lead: "The preview redrawing as the form is filled in, all in the browser.",
      },
      related: {
        heading: "More you can do with it",
        // emerald-500
        headingMark: {
          phrase: "More",
          type: "circle",
          color: "rgb(16 185 129)",
        },
        cards: OPEN_SOURCE_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about the open-source version",
        // emerald-500
        headingMark: {
          phrase: "open-source",
          type: "bracket",
          color: "rgb(16 185 129)",
        },
        lead: "The license, self-hosting, and what it's built with.",
      },
      closing: {
        heading: "Use it here, or run it yourself",
        // emerald-200
        headingMark: {
          phrase: "yourself",
          type: "highlight",
          color: "rgb(167 243 208)",
        },
        lead: "Free and open source. No account.",
      },
    },
    relatedSlugs: OPEN_SOURCE_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Is it really open source?",
        answer:
          "Yes. The source is public on GitHub under AGPL-3.0. You can read it, fork it and adapt it within that license.",
      },
      {
        question: "Can I use it commercially?",
        answer:
          "Yes, within AGPL-3.0. If you offer a modified version over a network, you offer its source too.",
      },
      {
        question: "How do I self-host it?",
        answer:
          "Clone the repository, install with pnpm, and deploy anywhere Next.js runs. The hosted copy has no feature a self-hosted one lacks.",
      },
      {
        question: "What is it built with?",
        answer:
          "Next.js and TypeScript, React Hook Form and Zod for the form, and react-pdf making the document in your browser.",
      },
      {
        question: "Can I change the template?",
        answer:
          "In the app you can change fields, tax labels, currency, language and notes. In a fork you can change the layout itself.",
      },
      {
        question: "Does it have ads?",
        answer:
          "No. There are no ads or ad networks, on the hosted copy or in the source.",
      },
    ],
  },
  "stripe-invoice-alternative": {
    slug: "stripe-invoice-alternative",
    metadata: {
      title: "Stripe Invoice Generator - Free, No Stripe Account",
      description:
        "A free Stripe invoice generator for when you need the invoice, not the payment stack. Fill in the Stripe-style layout, add your logo, download the PDF.",
      keywords:
        "stripe invoice generator, stripe invoice pdf, stripe invoice alternative, invoice without stripe, create invoice without stripe, stripe style invoice template, invoice generator with logo, simple PDF invoice, invoice billing software, business billing software, wave accounting alternative, zoho billing alternative, ad-free invoicing",
    },
    hero: {
      h1: "Stripe invoice generator, no Stripe account needed",
      // Stripe's own violet, for the template that borrows its layout
      h1Mark: {
        phrase: "no Stripe account needed",
        type: "underline",
        color: "rgb(99 91 255)",
      },
      subheading:
        "EasyInvoicePDF makes Stripe-style invoice PDFs for free, with no Stripe account: no payments setup, no products, no dashboard. Add your logo, pick the currency, press Download PDF.",
      ctaLabel: "Create a Stripe-style invoice",
      ctaHref: STRIPE_TEMPLATE_PATHNAME,
      scene: "stripe-logo-drop",
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "The Stripe-style layout",
        "Your logo on the invoice",
        "122 currencies, 13 languages",
        "No account",
      ],
      steps: {
        heading: "The invoice, without the payments stack",
        // violet-200
        headingMark: {
          phrase: "without the payments stack",
          type: "highlight",
          color: "rgb(221 214 254)",
        },
        lead: "For a document your client will pay by bank transfer anyway.",
        items: [
          {
            label: "No setup",
            title: "Skip the checklist",
            body: "Stripe Invoicing sits on a payments account: a business profile, products or prices, a dashboard. That is the right trade for card payments on a schedule. For a one-off PDF, the first step here is the form.",
            art: "stripe-no-setup",
          },
          {
            label: "Your client's language",
            title: "Long dates and amounts, written their way",
            body: "The Stripe-style template spells the date out and formats the amount for the PDF language, in any of 13, with the currency symbol where that language puts it.",
            art: "stripe-languages",
          },
          {
            label: "Part payments",
            title: "To pay, paid, left to pay",
            body: "A deposit already in? The invoice shows what was paid and what is left, so a part-paid invoice still reads clearly.",
            art: "stripe-part-paid",
          },
          {
            label: "What it is not",
            title: "An invoice, not billing software",
            body: "Wave, Zoho Billing and QuickBooks do the accounting around an invoice. This makes the PDF and makes no compliance guarantees. If you need the ledger, keep the suite.",
            art: "stripe-not-billing",
          },
        ],
      },
      stepsCta: {
        heading: "Your Stripe-style invoice is a minute away",
        // violet-400, which reads on the card's near-black
        headingMark: {
          phrase: "a minute away",
          type: "box",
          color: "rgb(167 139 250)",
        },
        lead: "Upload your logo, fill in the form, download. No Stripe account.",
      },
      feature: {
        heading: "Against Stripe Invoicing",
        lead: "A document generator against a payments platform. The difference is what you set up before a PDF exists.",
        art: "stripe-comparison",
      },
      video: {
        heading: "Full demo: a Stripe-style invoice, no account",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "More ways to make an invoice",
        cards: STRIPE_ALTERNATIVE_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about the Stripe-style invoice",
        // violet, as in the h1
        headingMark: {
          phrase: "Stripe-style invoice",
          type: "bracket",
          color: "rgb(99 91 255)",
        },
        lead: "Stripe, logos and what the PDF is not.",
      },
      closing: {
        heading: "Make your Stripe-style invoice now",
        // violet, as in the h1
        headingMark: {
          phrase: "now",
          type: "circle",
          color: "rgb(99 91 255)",
        },
        lead: "The Stripe-style layout. Free, open source, no account.",
      },
    },
    relatedSlugs: STRIPE_ALTERNATIVE_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Do I need a Stripe account?",
        answer:
          "No. Nothing here touches Stripe. The template borrows the layout, and the PDF is built in your browser.",
      },
      {
        question: "Can I accept payments through it?",
        answer:
          "No. It lays out the invoice and exports the PDF. Collect the money through your bank, your card processor or a payment link you paste into the payment fields, then record it on the invoice.",
      },
      {
        question: "Is this the same document Stripe produces?",
        answer:
          "It is a look-alike layout, not a Stripe product, and it carries no Stripe branding. The shape and typography will be familiar to anyone who has processed a Stripe invoice.",
      },
      {
        question: "Can I put my own logo on it?",
        answer:
          "Yes. Upload a JPEG, PNG or WebP up to 3MB and it prints at the top of the Stripe-style template, and on the default template too.",
      },
      {
        question: "Can I move to Stripe later?",
        answer:
          "Yes. Nothing here is a billing platform you have to migrate off. Adopt Stripe or any other processor whenever the invoicing volume justifies it.",
      },
      {
        question: "Is this billing software like Wave or Zoho?",
        answer:
          "No. Those are accounting suites that keep ledgers, chase payments and help with filing. This produces an invoice PDF and stops there.",
      },
      {
        question: "Do I need an account here?",
        answer:
          "No. There is no signup and no email step, and the invoice never leaves your browser during normal editing and PDF generation.",
      },
      {
        question: "Does it have ads?",
        answer:
          "No. No ads, no tracking pixels and no third-party scripts, which keeps the page fast.",
      },
    ],
  },
  "invoice-template-pdf": {
    slug: "invoice-template-pdf",
    metadata: {
      title: "Free Invoice Template PDF - Blank or Fill In Online",
      description:
        "A free invoice template PDF: download a blank, fillable invoice or a filled-in sample in A4 or US Letter, or fill one in online with the totals done. No signup.",
      keywords:
        "invoice pdf, invoice pdf format, blank invoice pdf, free pdf invoice generator, free invoice template PDF, blank invoice template pdf, fillable invoice template pdf, printable invoice template pdf, invoice template google docs, bill template google docs, billing template google docs, invoice template canva, small business invoice template, bill template, billing template free, free sample invoice, free invoice example, printable invoice template, invoice PDF download",
    },
    hero: {
      h1: "Free invoice template PDF you fill in online",
      // rose-500
      h1Mark: {
        phrase: "fill in online",
        type: "underline",
        color: "rgb(244 63 94)",
      },
      subheading:
        "EasyInvoicePDF is a free invoice template you fill in online, not a Word file to repair: type into the fields, watch the PDF redraw beside them, and download it when it reads right.",
      ctaLabel: "Fill in and download a PDF",
      ctaHref: APP_HREF,
      scene: "template-pdf-app",
      downloads: [
        {
          label: "Prefer a blank PDF to fill in or print?",
          files: [
            { label: "Download A4", href: BLANK_INVOICE_PDF_HREFS.a4 },
            {
              label: "Download US Letter",
              href: BLANK_INVOICE_PDF_HREFS.letter,
            },
          ],
        },
        {
          label: "Want to see a finished one first? Sample invoice PDF:",
          files: [
            { label: "US Letter", href: SAMPLE_INVOICE_PDF_HREFS.letter },
            { label: "A4", href: SAMPLE_INVOICE_PDF_HREFS.a4 },
          ],
        },
      ],
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "Blank PDF in A4 and US Letter",
        "Totals as you type",
        "13 languages",
        "No account",
      ],
      steps: {
        heading: "From template to PDF in four steps",
        // rose-500
        headingMark: {
          phrase: "four steps",
          type: "circle",
          color: "rgb(244 63 94)",
        },
        lead: "The layout is fixed and only the content is yours, so there is nothing to break.",
        items: [
          {
            label: "A form, not a file",
            title: "Type into fields, not a Word file",
            body: "Adding a line item adds a row. The footer never jumps to a second page and the fonts never swap on someone else's computer.",
            art: "template-pdf-form",
          },
          {
            label: "Totals as you type",
            title: "The math is done for you",
            body: "Subtotal, tax and total recalculate on every keystroke, and the total is written out in words. Call the tax VAT, GST or Sales Tax.",
            art: "template-pdf-totals",
          },
          {
            label: "The invoice PDF format",
            title: "Every part a standard invoice has",
            body: "Seller and buyer, a number and dates, line items, tax, the total and how to pay. Hide any field you don't use and the PDF has no empty rows.",
            art: "template-pdf-format",
          },
          {
            label: "Blank PDF",
            title: "Or print a blank one",
            body: "Every field is fillable in a PDF reader, and each sits on a ruled line for a pen. Room for ten line items. On paper the math is yours.",
            art: "template-pdf-blank",
          },
        ],
      },
      stepsCta: {
        heading: "Your invoice PDF is a minute away",
        // rose-500, which also reads on the card's near-black
        headingMark: {
          phrase: "invoice PDF",
          type: "box",
          color: "rgb(244 63 94)",
        },
        lead: "Fill in the form, check the preview, download. No account.",
      },
      feature: {
        heading: "A form against a Word or Google Docs template",
        lead: "Both end in a PDF. The difference shows up between the first invoice and the tenth.",
        art: "template-pdf-comparison",
      },
      video: {
        heading: "Full demo: fill in the invoice template",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "More templates",
        cards: INVOICE_TEMPLATE_PDF_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about the PDF template",
        // rose-500
        headingMark: {
          phrase: "PDF template",
          type: "bracket",
          color: "rgb(244 63 94)",
        },
        lead: "The blank PDF, the format, and what it doesn't do.",
      },
      closing: {
        heading: "Fill in your invoice now",
        // rose-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(254 205 211)",
        },
        lead: "Online or on paper. Free, open source, no account.",
      },
    },
    relatedSlugs: INVOICE_TEMPLATE_PDF_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Can I download a blank invoice template PDF?",
        answer:
          "Yes, in A4 or US Letter, from the links at the top of the page. It's fillable in any PDF reader and printable, with ruled lines for writing by hand. It doesn't total anything for you; the online template does.",
      },
      {
        question: "Is there a sample invoice PDF I can look at?",
        answer:
          "Yes. The sample links at the top of the page open a finished invoice, a freelancer billing a client in US dollars with sales tax, made with this template. It shows what your own PDF will look like, down to the small footer credit, and every name and number on it is made up.",
      },
      {
        question: "What is the standard invoice PDF format?",
        answer:
          "There is no single official layout, but an invoice PDF normally carries the seller and buyer details, an invoice number, the issue and due dates, line items with quantity and price, the tax, the total, and how to pay. Both the online template and the blank PDF have all of them.",
      },
      {
        question: "Is this better than a Word invoice template?",
        answer:
          "For anything past the first invoice, yes. A Word template makes you retype the totals and repair the table when you add a line item. Here the totals follow the line items and the PDF is what you're already looking at.",
      },
      {
        question: "Can I get the invoice as a Word or Excel file?",
        answer:
          "The online template downloads a PDF, which is what clients and accounts teams expect and what renders the same everywhere. If you'd rather work in a file, there are free Word and Excel invoice templates too, in UK and US versions; the Excel one adds up the totals.",
      },
      {
        question: "Can I reuse it next month?",
        answer:
          "Yes. The invoice you last edited stays in your browser, so reopening the page brings it back. Change the number, the dates and the line items, then download again.",
      },
      {
        question: "Is it free?",
        answer:
          'Yes, with no paywall and no signup. There is no watermark across the invoice, only a small "Created with easyinvoicepdf.com" line in the footer. The source is on GitHub under AGPL-3.0.',
      },
    ],
  },
  "multi-language-invoice-generator": {
    slug: "multi-language-invoice-generator",
    metadata: {
      title: "Multi-Language Invoice Generator - Free PDF, 13 Languages",
      description:
        "Create a professional invoice in 13 languages, from Swedish to Brazilian Portuguese. Labels, dates and the amount in words are all localized. Free, no signup.",
      keywords:
        "multi language invoice generator, invoice in spanish, invoice in german, invoice in french, invoice in different languages, multilingual invoice template, swedish invoice generator, norwegian invoice generator, german invoice template, spanish invoice generator, brazilian portuguese invoice generator, invoice amount in words, foreign language invoice, international invoice PDF",
    },
    hero: {
      h1: "Invoice generator in 13 languages",
      // sky-200
      h1Mark: {
        phrase: "13 languages",
        type: "highlight",
        color: "rgb(186 230 253)",
      },
      subheading:
        "EasyInvoicePDF is a free invoice generator in 13 languages: pick one and the whole invoice follows, from every label and date to the tax wording and the amount in words. Currency is a separate choice. No signup.",
      ctaLabel: "Invoice in your language",
      // sky-600
      ctaHref: APP_HREF,
      scene: "multi-language-dropdown",
      heroVideo: {
        embedUrl: VIDEO_MULTI_LANGUAGE_YOUTUBE_URL,
        title:
          "EasyInvoicePDF: 10 languages and 100+ currencies support #invoice #oss #freelancelife",
        description:
          "A walkthrough of picking an invoice language and currency, and the PDF changing with them.",
        uploadDate: "2026-09-08T16:36:13-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/ITMeKohyz3I/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See what changes",
      proofPoints: [
        "13 languages",
        "122 currencies",
        "Amount in words in every language",
        "No signup",
      ],
      steps: {
        heading: "One switch, and the whole invoice changes language",
        // sky-600
        headingMark: {
          phrase: "whole invoice",
          type: "box",
          color: "rgb(2 132 199)",
        },
        lead: "Not only the word for invoice. This is everything the language setting rewrites on the PDF.",
        items: [
          {
            label: "Every label",
            title: "The whole document, not one word",
            body: "Seller and buyer blocks, tax number, line item columns, totals, payment terms and the footer all switch together. Your own text stays as you typed it.",
            art: "multi-language-every-label",
          },
          {
            label: "Amount in words",
            title: "The total, written out with real grammar",
            body: "Each language carries its own rules, so the words come out the way a native speaker writes them. Most invoice tools leave this part in English.",
            art: "multi-language-amount-in-words",
          },
          {
            label: "Dates and tax wording",
            title: "Local dates and the local word for VAT",
            body: "Every language has its own long date, which the Stripe-style template starts with, and its own word for VAT. Switch to ISO dates, or type GST or Sales Tax, whenever you need to.",
            art: "multi-language-dates-and-tax",
          },
          {
            label: "Currency stays separate",
            title: "A Swedish invoice in EUR? Fine.",
            body: "Language and currency are two settings. Pick any of 122 currencies, and the number format follows the invoice language.",
            art: "multi-language-currency-separate",
          },
        ],
      },
      stepsCta: {
        heading: "Pick a language and see it change",
        // sky-200, which also reads on the card's near-black
        headingMark: {
          phrase: "Pick a language",
          type: "circle",
          color: "rgb(186 230 253)",
        },
        lead: "No signup. The preview redraws as soon as you switch.",
      },
      feature: {
        heading: "All 13 languages, and their word for invoice",
        lead: "The title the Stripe-style template prints at the top of the page.",
        art: "multi-language-grid",
      },
      video: {
        heading: "Watch it switch",
        // sky-600
        headingMark: {
          phrase: "Watch it switch",
          type: "underline",
          color: "rgb(2 132 199)",
        },
        lead: "Picking an invoice language and currency, and the PDF changing with them.",
      },
      related: {
        heading: "One language in depth",
        // sky-200
        headingMark: {
          phrase: "in depth",
          type: "highlight",
          color: "rgb(186 230 253)",
        },
        cards: MULTI_LANGUAGE_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about invoices in other languages",
        // sky-600
        headingMark: {
          phrase: "other languages",
          type: "bracket",
          color: "rgb(2 132 199)",
        },
        lead: "Which languages, what changes, and what stays yours.",
      },
      closing: {
        heading: "Invoice your client in their language",
        // sky-600
        headingMark: {
          phrase: "their language",
          type: "underline",
          color: "rgb(2 132 199)",
        },
        lead: "13 languages. Free, open source, no signup.",
      },
    },
    relatedSlugs: MULTI_LANGUAGE_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Which languages can I create an invoice in?",
        answer:
          "Thirteen: English, Polish, Dutch, French, German, Italian, Norwegian, Portuguese, Brazilian Portuguese, Russian, Spanish, Swedish and Ukrainian.",
      },
      {
        question: "Does changing the language change the currency?",
        answer:
          "No. They're separate, so a Swedish invoice can be in EUR. Number formatting follows the language, and 122 currencies are available.",
      },
      {
        question: "Is the amount in words translated too?",
        answer:
          "Yes, with each language's grammar: Swedish writes one word, Norwegian adds og, and German runs it all together.",
      },
      {
        question: "Can I use my own word for VAT?",
        answer:
          "Yes. It defaults to the local term, like Moms, MwSt. or IVA, and you can type GST, Sales Tax or anything else.",
      },
      {
        question: "Can I send the same invoice in two languages?",
        answer:
          "Switch the language and download again. Your content stays the same, only the printed labels change.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. No signup, email or card. The PDF is made in your browser, so your data never reaches a server.",
      },
    ],
  },
  "swedish-invoice-generator": {
    slug: "swedish-invoice-generator",
    metadata: {
      title: "Swedish Invoice Template (Svenska) - Free PDF in SEK",
      description:
        "Create a Swedish invoice PDF with SEK amounts, moms wording and Swedish labels on every field. The total is written out in Swedish. Free, no account.",
      keywords:
        "swedish invoice generator, invoice svenska, faktura på engelska, invoice generator sweden, faktura mall, fakturamall gratis, swedish invoice template, invoice in SEK, moms invoice, swedish krona invoice, faktura pdf, invoice for swedish clients",
    },
    hero: {
      h1: "Create a Swedish invoice in SEK",
      // blue-600, the blue of the Swedish flag
      h1Mark: { phrase: "Swedish", type: "underline", color: "rgb(37 99 235)" },
      subheading:
        "EasyInvoicePDF is a free Swedish invoice generator: set the PDF language to Swedish and every label follows, from Säljare and Köpare to the moms wording and the total in words. Bill in SEK or any other currency. No account.",
      ctaLabel: "Create a Swedish invoice",
      ctaHref: APP_HREF,
      scene: "swedish-sek-pdf",
      heroVideo: {
        embedUrl: VIDEO_NORDIC_INVOICE_YOUTUBE_URL,
        title: "EasyInvoicePDF: Swedish and Norwegian Invoice Generator",
        description:
          "A walkthrough of creating an invoice in Swedish and in Norwegian, with SEK and NOK amounts.",
        uploadDate: "2026-09-14T16:04:04-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/cFFR-Y_obcU/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See what changes",
      proofPoints: [
        "Swedish labels on every field",
        `SEK as ${SEK_EXAMPLE}`,
        "Total in Swedish words",
        "No account",
      ],
      steps: {
        heading: "Pick Swedish, and the faktura reads Swedish",
        // blue-200
        headingMark: {
          phrase: "reads Swedish",
          type: "highlight",
          color: "rgb(191 219 254)",
        },
        lead: "Every label, the krona format, the total in words and the dates.",
        items: [
          {
            label: "Every label",
            title: "Säljare, Köpare, Moms",
            body: "The seller and buyer blocks, the line items, the tax and the totals print in Swedish, from a Swedish translation rather than an English string with a Swedish title on top.",
            art: "swedish-labels",
          },
          {
            label: "Swedish krona",
            title: `${SEK_EXAMPLE}, the way Sweden writes it`,
            body: `On the Stripe-style template SEK takes a space between thousands, a comma before the öre and kr after the figure. The default template prints the same figure with SEK after it.`,
            art: "swedish-krona-format",
          },
          {
            label: "Total in words",
            title: "One word for the whole total",
            body: "Swedish writes the number as a single compound, ettusentvåhundratrettiofyra for 1234, with ett and tusen joined as ettusen: two t's, not three.",
            art: "swedish-compound-words",
          },
          {
            label: "Dates",
            title: "Already in Swedish order",
            body: "Sweden dates the ISO way, which is the default template's format: 2025-12-17. The Stripe-style template spells it out as 17 december 2025.",
            art: "swedish-dates",
          },
        ],
      },
      stepsCta: {
        heading: "Your Swedish faktura is a minute away",
        // blue-400, which reads on the card's near-black
        headingMark: {
          phrase: "faktura",
          type: "circle",
          color: "rgb(96 165 250)",
        },
        lead: "Set the language to Swedish, fill in the form, download. No account.",
      },
      feature: {
        heading: "Swedish invoice terms in English",
        lead: "The labels the PDF prints. Need a faktura på engelska instead? Switch the language to English and keep SEK; nothing else changes.",
        art: "swedish-terms",
      },
      video: {
        heading: "A Swedish invoice in SEK, step by step",
        lead: "Creating an invoice in Swedish and in Norwegian, with SEK and NOK amounts.",
      },
      related: {
        heading: "Invoicing in other languages",
        cards: SWEDISH_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about Swedish invoices",
        // blue-600
        headingMark: {
          phrase: "Swedish invoices",
          type: "bracket",
          color: "rgb(37 99 235)",
        },
        lead: "The words, the currency and what the PDF is not.",
      },
      closing: {
        heading: "Make your Swedish faktura now",
        // blue-600
        headingMark: {
          phrase: "now",
          type: "box",
          color: "rgb(37 99 235)",
        },
        lead: "Swedish or English. Free, open source, no account.",
      },
    },
    relatedSlugs: SWEDISH_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question:
          "Can I write the invoice in Swedish but charge in another currency?",
        answer:
          "Yes. Language and currency are separate settings, so Swedish wording works with any of the 122 currencies. Billing a German client in euros while keeping Swedish labels takes one dropdown.",
      },
      {
        question: "What is invoice in Swedish?",
        answer:
          "Faktura. With Swedish selected, the PDF is titled Faktura and the invoice number is labelled Fakturanummer.",
      },
      {
        question:
          "Can I write the invoice in English for a Swedish client, or the other way round?",
        answer:
          "Yes. Language is one dropdown, so the same invoice can be downloaded in Swedish and in English. Amounts, items and dates stay exactly as you entered them.",
      },
      {
        question: "Does the invoice say moms or VAT?",
        answer:
          "Moms. Picking Swedish sets the tax label to Moms on the line items and Momssats in the summary table. You can replace it with your own wording, and the generator uses that everywhere the tax appears.",
      },
      {
        question: "How is the total written out in Swedish?",
        answer:
          "As one compound word. The generator spells 1234 as ettusentvåhundratrettiofyra, joining ett and tusen into ettusen the way Swedish spelling requires.",
      },
      {
        question: "Which date format does a Swedish invoice use?",
        answer:
          "The default template dates the invoice 2025-12-17, which matches Swedish practice. The Stripe-style template writes 17 december 2025. Both can be changed to any of the other formats.",
      },
      {
        question: "How are SEK amounts formatted?",
        answer: `The Stripe-style template prints ${SEK_EXAMPLE}, with a space between thousands and a comma before the decimals. The default template prints the same figure with SEK after it.`,
      },
      {
        question: "Do I need an account to create a Swedish invoice?",
        answer:
          "No. There is no signup and no email step. The PDF is built in your browser, so the invoice data never reaches a server.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It produces invoice PDFs and does not file, track or reconcile anything, and it makes no compliance guarantees. Check the result against your own bookkeeping requirements.",
      },
    ],
  },
  "norwegian-invoice-generator": {
    slug: "norwegian-invoice-generator",
    metadata: {
      title: "Norwegian Invoice Generator - Free PDF in NOK",
      description:
        "Create a Norwegian invoice PDF with NOK amounts, MVA wording and Norwegian labels on every field. The total is written out in Bokmål. Free, no account.",
      keywords:
        "norwegian invoice generator, invoice generator norway, faktura mal, fakturamal gratis, norwegian invoice template, invoice in NOK, MVA invoice, norwegian krone invoice, faktura pdf norge, invoice for norwegian clients",
    },
    hero: {
      h1: "Create a Norwegian invoice in NOK",
      // red-600, the red of the Norwegian flag
      h1Mark: {
        phrase: "Norwegian",
        type: "underline",
        color: "rgb(220 38 38)",
      },
      subheading:
        "EasyInvoicePDF is a free Norwegian invoice generator: set the PDF language to Norwegian and every label follows in Bokmål, from Selger and Kjøper to MVA and the total in words. Bill in NOK or any other currency. No account.",
      ctaLabel: "Create a Norwegian invoice",
      ctaHref: APP_HREF,
      scene: "norwegian-nok-pdf",
      heroVideo: {
        embedUrl: VIDEO_NORDIC_INVOICE_YOUTUBE_URL,
        title: "EasyInvoicePDF: Swedish and Norwegian Invoice Generator",
        description:
          "A walkthrough of creating an invoice in Swedish and in Norwegian, with SEK and NOK amounts.",
        uploadDate: "2026-09-14T16:04:04-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/cFFR-Y_obcU/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See what changes",
      proofPoints: [
        "Bokmål labels on every field",
        "MVA and Org.nr",
        "NOK or any other currency",
        "Total in Norwegian words",
        "No account",
      ],
      steps: {
        heading: "Pick Norwegian, and the small things come right",
        // red-600
        headingMark: {
          phrase: "small things",
          type: "box",
          color: "rgb(220 38 38)",
        },
        lead: "The labels, and the details translations tend to lose: og in the total, the point after the day, today's Bokmål spelling.",
        items: [
          {
            label: "Every label",
            title: "Selger, Kjøper, MVA",
            body: "Every label prints in Bokmål, down to the totals: Å betale, Betalt and Gjenstår å betale, so a part-paid invoice in NOK still adds up for the client.",
            art: "norwegian-totals",
          },
          {
            label: "Total in words",
            title: "Og before the last group",
            body: "1234 NOK is ett tusen to hundre og trettifire. Norwegian keeps the groups apart and brings in the last one with og; Swedish, next door, runs the whole number into one word.",
            art: "norwegian-og",
          },
          {
            label: "Dates",
            title: "17. desember, with the point",
            body: "Norwegian writes the day as an ordinal, so a full stop follows the number. The Stripe-style template keeps it; the default template dates the invoice 2025-12-17.",
            art: "norwegian-ordinal",
          },
          {
            label: "Modern Bokmål",
            title: "Sju and tjue, not syv and tyve",
            body: "The words follow today's spelling. Språkrådet accepts the older forms too, so this is a choice between two correct spellings.",
            art: "norwegian-spelling",
          },
        ],
      },
      stepsCta: {
        heading: "Your Norwegian faktura is a minute away",
        // red-400, which reads on the card's near-black
        headingMark: {
          phrase: "faktura",
          type: "circle",
          color: "rgb(248 113 113)",
        },
        lead: "Set the language to Norwegian, pick NOK, fill in the form, download. No account.",
      },
      feature: {
        heading: "Norwegian invoice terms in English",
        lead: "The labels the PDF prints, for a client who reads one language and not the other.",
        art: "norwegian-terms",
      },
      video: {
        heading: "A Norwegian invoice in NOK, step by step",
        lead: "Creating an invoice in Swedish and in Norwegian, with SEK and NOK amounts.",
      },
      related: {
        heading: "Invoicing in other languages",
        cards: NORWEGIAN_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about Norwegian invoices",
        // red-600
        headingMark: {
          phrase: "Norwegian invoices",
          type: "bracket",
          color: "rgb(220 38 38)",
        },
        lead: "The words, the currency and what the PDF is not.",
      },
      closing: {
        heading: "Make your Norwegian faktura now",
        // red-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(254 202 202)",
        },
        lead: "Norwegian or English. Free, open source, no account.",
      },
    },
    relatedSlugs: NORWEGIAN_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question:
          "Can I write the invoice in Norwegian but charge in another currency?",
        answer:
          "Yes. Language and currency are separate settings, so Norwegian wording works with any of the 122 currencies. Billing a Swedish client in SEK while keeping Norwegian labels takes one dropdown.",
      },
      {
        question: "What is invoice in Norwegian?",
        answer:
          "Faktura. With Norwegian selected, the PDF is titled Faktura, and the line items, tax and totals use Bokmål labels.",
      },
      {
        question: "Does the invoice say MVA or VAT?",
        answer:
          "MVA. Picking Norwegian sets the tax label to MVA on the line items and in the summary table. You can replace it with your own wording, and the generator uses that everywhere the tax appears.",
      },
      {
        question: "Is this Bokmål or Nynorsk?",
        answer:
          "Bokmål. The language code is nb, and the wording and number spelling follow modern Bokmål. Nynorsk is not offered at the moment.",
      },
      {
        question: "How is the total written out in Norwegian?",
        answer:
          "As ett tusen to hundre og trettifire for 1234. Tens and units join into a single word, og introduces the final group under a hundred, and the modern sju and tjue spellings are used.",
      },
      {
        question: "Which date format does a Norwegian invoice use?",
        answer:
          "The Stripe-style template writes 17. desember 2025, keeping the ordinal point Norwegian uses. The default template dates the invoice 2025-12-17. Both can be changed.",
      },
      {
        question: "Do I need an account to create a Norwegian invoice?",
        answer:
          "No. There is no signup and no email step. The PDF is built in your browser, so the invoice data never reaches a server.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It produces invoice PDFs and does not file, track or reconcile anything, and it makes no compliance guarantees. Check the result against your own bookkeeping requirements.",
      },
    ],
  },
  "spanish-invoice-generator": {
    slug: "spanish-invoice-generator",
    metadata: {
      title: "Invoice in Spanish - Free Factura Template & Generator (PDF)",
      description:
        "Create an invoice in Spanish, a factura, with IVA wording and Spanish labels on every field. The total is written out in Spanish words. Free PDF, no signup.",
      keywords:
        "invoice in spanish, spanish invoice, spanish invoice template, how to say invoice in spanish, invoice in spanish translation, factura, factura en inglés, invoice en español, factura template, IVA invoice, bilingual invoice",
    },
    hero: {
      h1: "Create an invoice in Spanish (Factura)",
      // orange-200, a marker over the word the page is named for
      h1Mark: {
        phrase: "(Factura)",
        type: "highlight",
        color: "rgb(254 215 170)",
      },
      subheading:
        "EasyInvoicePDF makes an invoice in Spanish, a factura, for free: set the PDF language to Spanish and every label follows, with the IVA wording, the dates and the total in Spanish words. Any currency, nothing to sign up for.",
      ctaLabel: "Create a Spanish invoice",
      ctaHref: APP_HREF,
      scene: "spanish-pdf",
      heroVideo: {
        embedUrl: VIDEO_MULTI_LANGUAGE_YOUTUBE_URL,
        title:
          "EasyInvoicePDF: 10 languages and 100+ currencies support #invoice #oss #freelancelife",
        description:
          "A walkthrough of picking an invoice language and currency, and the PDF changing with them.",
        uploadDate: "2026-09-08T16:36:13-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/ITMeKohyz3I/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See what changes",
      proofPoints: [
        "Spanish labels on every field",
        "IVA and NIF/CIF",
        "Total in Spanish words",
        "No account",
      ],
      steps: {
        heading: "One switch, and the factura is Spanish throughout",
        // orange-400
        headingMark: {
          phrase: "Spanish throughout",
          type: "circle",
          color: "rgb(251 146 60)",
        },
        lead: "Not a Spanish title on an English invoice. Every printed word comes from the Spanish translation.",
        items: [
          {
            label: "Every label",
            title: "Vendedor, Comprador, IVA",
            body: "Set PDF language to Spanish and the seller and buyer blocks, the line items, the tax and the totals all print in Spanish.",
            art: "spanish-glossary",
          },
          {
            label: "Your tax, your label",
            title: "IVA by default, IGIC from the Canaries",
            body: "The tax reads IVA, with Tipo IVA for the rate. Billing under IGIC, or IVA with a Mexican RFC? Rename the tax and the tax number label, and the PDF prints yours.",
            art: "spanish-tax-label",
          },
          {
            label: "Total in words",
            title: "Written the way Spanish counts",
            body: "1234 becomes mil doscientos treinta y cuatro: mil, never un mil, and the y that joins tens and units.",
            art: "spanish-words",
          },
          {
            label: "Any currency",
            title: "Spanish punctuation, in euros, pesos or dollars",
            body: "Currency is its own setting, so bill in any of 122. Amounts take a point between thousands and a comma before the cents: 1.234,56.",
            art: "spanish-currency",
          },
        ],
      },
      stepsCta: {
        heading: "Your Spanish factura is a minute away",
        // orange-400, which also reads on the card's near-black
        headingMark: {
          phrase: "factura",
          type: "box",
          color: "rgb(251 146 60)",
        },
        lead: "Set the language to Spanish, fill in the form, download. No account.",
      },
      feature: {
        heading: "Spanish invoice terms in English",
        lead: "The labels the PDF prints, with their English equivalents, for a client who reads one language and not the other.",
        art: "spanish-terms",
      },
      video: {
        heading: "Switching an invoice to Spanish",
        lead: "Pick an invoice language and currency, and watch the PDF change with them.",
      },
      related: {
        heading: "Invoicing in other languages",
        cards: SPANISH_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about Spanish invoices",
        // orange-400
        headingMark: {
          phrase: "Spanish invoices",
          type: "bracket",
          color: "rgb(251 146 60)",
        },
        lead: "The words, the tax and what the PDF is not.",
      },
      closing: {
        heading: "Make your Spanish factura now",
        // orange-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(254 215 170)",
        },
        lead: "Spanish or English. Free, open source, no account.",
      },
    },
    relatedSlugs: SPANISH_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "How do you say invoice in Spanish?",
        answer:
          "Factura. With Spanish selected, the PDF is titled Factura and the number is labelled Factura n.º on the default template, or Número de factura on the Stripe-style one.",
      },
      {
        question: "What is factura in English?",
        answer:
          "Invoice. To send a Spanish-speaking business an invoice in English, keep the language on English; to send it in Spanish, switch to Spanish. The content stays the same either way.",
      },
      {
        question: "Does the invoice say IVA or VAT?",
        answer:
          "IVA. Picking Spanish sets the tax label to IVA on the line items and Tipo IVA in the summary. You can replace it with your own wording, such as IGIC, and it is used everywhere the tax appears.",
      },
      {
        question: "Can I use it for Mexico or other Latin American countries?",
        answer:
          "For the wording, yes: rename NIF/CIF to RFC or your local tax ID and pick the currency. It produces a PDF, not a CFDI or any other government e-invoice, so check whether your invoices must be issued through one.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. There is no signup and no email step. The PDF is built in your browser, so the invoice data never reaches a server.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It produces invoice PDFs and does not file, track or reconcile anything, and it makes no compliance guarantees. Check the result against your own bookkeeping requirements.",
      },
    ],
  },
  "german-invoice-generator": {
    slug: "german-invoice-generator",
    metadata: {
      title: "Invoice in German - Free Rechnung Generator (PDF)",
      description:
        "Create an invoice in German, a Rechnung, with MwSt. wording and German labels on every field. The total is written out in German. Free PDF, no signup.",
      keywords:
        "invoice in german, german invoice, german invoice template, invoice deutsch, rechnung englisch, rechnung auf englisch, englische rechnung vorlage, rechnungsvorlage englisch, MwSt invoice, kleinunternehmer rechnung englisch",
    },
    hero: {
      h1: "Create an invoice in German (Rechnung)",
      // amber-500, the gold of the German flag
      h1Mark: {
        phrase: "(Rechnung)",
        type: "underline",
        color: "rgb(245 158 11)",
      },
      subheading:
        "EasyInvoicePDF makes an invoice in German, a Rechnung, for free: set the PDF language to German and every label follows, down to the total in words. Or keep it in English for a client abroad. No account to make.",
      ctaLabel: "Create a German invoice",
      ctaHref: APP_HREF,
      scene: "german-pdf",
      heroVideo: {
        embedUrl: VIDEO_MULTI_LANGUAGE_YOUTUBE_URL,
        title:
          "EasyInvoicePDF: 10 languages and 100+ currencies support #invoice #oss #freelancelife",
        description:
          "A walkthrough of picking an invoice language and currency, and the PDF changing with them.",
        uploadDate: "2026-09-08T16:36:13-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/ITMeKohyz3I/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "German labels on every field",
        "MwSt. and USt-IdNr",
        "Total in German words",
        "No account",
      ],
      steps: {
        heading: "A Rechnung in four steps",
        // amber-200
        headingMark: {
          phrase: "four steps",
          type: "highlight",
          color: "rgb(253 230 138)",
        },
        lead: "Pick German once. The labels, the tax wording, the dates and the total follow.",
        items: [
          {
            label: "German labels",
            title: "Deutsch on every label",
            body: "Set PDF language to German and the whole document is relabelled, not just the title. This is what it prints, with the English beside it.",
            art: "german-glossary",
          },
          {
            label: "MwSt. and dates",
            title: "MwSt. and the date, the German way",
            body: "The tax reads MwSt., with MwSt.-Satz for the rate, and amounts take a decimal comma. Pick DD.MM.YYYY for 17.12.2025, or use the Stripe-style template for 17. Dezember 2025.",
            art: "german-tax-and-dates",
          },
          {
            label: "Kleinunternehmer",
            title: "No MwSt. under § 19 UStG",
            body: "Set the rate to 0, switch the tax columns' In PDF toggles off and say why in the notes. Check the exact wording with your Steuerberater.",
            art: "german-kleinunternehmer",
          },
          {
            label: "Rechnung auf Englisch",
            title: "The same invoice, in English",
            body: "Billing a client outside Germany? Switch the language and download again. Line items, amounts and dates stay as you entered them; the labels, the number punctuation and the total in words change language.",
            art: "german-english-toggle",
          },
        ],
      },
      stepsCta: {
        heading: "Your Rechnung is one dropdown away",
        // amber-500, which also reads on the card's near-black
        headingMark: {
          phrase: "Rechnung",
          type: "box",
          color: "rgb(245 158 11)",
        },
        lead: "Set the language to German, fill in the form, download. No account.",
      },
      feature: {
        heading: "What a German invoice has to show",
        lead: "German VAT law lists what an invoice must contain. The form has a field for each, labelled the way a German accountant expects.",
        art: "german-invoice-checklist",
      },
      video: {
        heading: "Switching an invoice to German",
        lead: "Pick an invoice language and currency, and watch the PDF change with them.",
      },
      related: {
        heading: "Invoicing beyond Germany",
        cards: GERMAN_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about German invoices",
        // amber-500
        headingMark: {
          phrase: "German invoices",
          type: "bracket",
          color: "rgb(245 158 11)",
        },
        lead: "The words, the tax and what the PDF is not.",
      },
      closing: {
        heading: "Make your German Rechnung now",
        // amber-500
        headingMark: {
          phrase: "now",
          type: "circle",
          color: "rgb(245 158 11)",
        },
        lead: "German or English. Free, open source, no account.",
      },
    },
    relatedSlugs: GERMAN_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "What is invoice in German?",
        answer:
          "Rechnung. With German selected, the PDF is titled Rechnung and the number reads Rechnungsnummer.",
      },
      {
        question: "What is Rechnung in English?",
        answer:
          "Invoice. For a Rechnung auf Englisch, keep the language on English and every label and the total in words print in English.",
      },
      {
        question: "Does it say MwSt. or USt.?",
        answer:
          "MwSt., with MwSt.-Satz for the rate. Rename it to USt. or anything else and it changes everywhere.",
      },
      {
        question: "Can I write a Kleinunternehmer invoice?",
        answer:
          "Yes. Set the rate to 0, hide the tax columns with their In PDF switches and add the § 19 UStG note. Check the wording with your Steuerberater.",
      },
      {
        question: "Is this an XRechnung or ZUGFeRD e-invoice?",
        answer:
          "No, it makes a PDF. If a structured e-invoice is required, you need a tool that issues one.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. The PDF is built in your browser, so the invoice never reaches a server.",
      },
    ],
  },
  "contractor-invoice-template": {
    slug: "contractor-invoice-template",
    metadata: {
      title: "Free Contractor Invoice Template - PDF in USD",
      description:
        "A free independent contractor invoice template. Bill hours or a flat fee in US dollars, date it MM/DD/YYYY, and download the PDF. No signup.",
      keywords:
        "contractor invoice template, independent contractor invoice template, invoice template for contractors, contractor invoice, independent contractor invoice, 1099 invoice template, 1099 contractor invoice template, hourly invoice template, contractor invoice pdf, blank contractor invoice pdf, printable contractor invoice, free contractor invoice",
    },
    hero: {
      h1: "Free contractor invoice template",
      // teal-500
      h1Mark: {
        phrase: "contractor",
        type: "underline",
        color: "rgb(20 184 166)",
      },
      subheading:
        "EasyInvoicePDF is a free contractor invoice template: bill a client for hours or a flat fee, in US dollars, on a PDF that looks the same in every inbox. No account, and nothing you type leaves your browser.",
      ctaLabel: "Create a contractor invoice",
      ctaHref: APP_HREF,
      scene: "contractor-hours-pdf",
      downloads: [
        {
          label: "Prefer a blank PDF to fill in or print?",
          files: [
            {
              label: "Download US Letter",
              href: BLANK_INVOICE_PDF_HREFS.letter,
            },
            { label: "Download A4", href: BLANK_INVOICE_PDF_HREFS.a4 },
          ],
        },
      ],
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "Hours × rate, totaled",
        "USD and US dates",
        "Blank PDF in US Letter",
        "No account",
      ],
      steps: {
        heading: "A contractor invoice in four steps",
        // teal-500
        headingMark: {
          phrase: "four steps",
          type: "box",
          color: "rgb(20 184 166)",
        },
        lead: "Hours in, a clean PDF out, set up the way a US client reads it.",
        items: [
          {
            label: "Hours × rate",
            title: "Bill by the hour, or a flat fee",
            body: "Hours go in quantity, hrs in unit, your rate in price. A fixed-price job is one line with a quantity of 1. Mix both on one invoice.",
            art: "contractor-hours",
          },
          {
            label: "USD and US dates",
            title: "Dollars and dates a US client reads",
            body: "Pick MM/DD/YYYY, or MMMM D, YYYY to write March 20, 2026. The default template prints amounts as 1,234.56 USD; the Stripe-style one prints $1,234.56.",
            art: "contractor-usd-dates",
          },
          {
            label: "Sales tax",
            title: "Sales tax, only if you charge it",
            body: "The label defaults to VAT. Rename it to Sales Tax and set a rate, or set the rate to 0 for plain amounts. Hiding the tax columns only changes the layout; the total still includes any tax. Rules vary by state.",
            art: "contractor-sales-tax",
          },
          {
            label: "Keep your SSN off",
            title: `Your tax ID goes on the ${W_9}, not the invoice`,
            body: "The tax number field is optional and can be hidden. Have an EIN you want shown? Rename the label to EIN and fill it in.",
            art: "contractor-tax-id",
          },
        ],
      },
      stepsCta: {
        heading: "Send this month's hours today",
        // teal-500, which also reads on the card's near-black
        headingMark: {
          phrase: "hours",
          type: "circle",
          color: "rgb(20 184 166)",
        },
        lead: "Your details stay in this browser, so next month starts filled in.",
      },
      feature: {
        heading: "What a contractor invoice needs",
        lead: "Accounts payable pays faster when nothing has to be asked twice. Each of these is a field in the form.",
        art: "contractor-checklist",
      },
      video: {
        heading: "Full demo: a contractor invoice",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "More for independent work",
        cards: CONTRACTOR_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about contractor invoices",
        // teal-500
        headingMark: {
          phrase: "contractor invoices",
          type: "bracket",
          color: "rgb(20 184 166)",
        },
        lead: "Hours, tax and the 1099 question.",
      },
      closing: {
        heading: "Bill your hours now",
        // teal-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(153 246 228)",
        },
        lead: "USD, US dates, totals added for you. Free and open source.",
      },
    },
    relatedSlugs: CONTRACTOR_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Is this a 1099 invoice template?",
        answer:
          "There is no special 1099 invoice. A 1099 contractor sends an ordinary invoice, and the client files a 1099-NEC from its own records at year end. Your tax ID goes to the client on a W-9.",
      },
      {
        question: "Is there a blank contractor invoice template PDF?",
        answer:
          "Yes. Download a blank, fillable invoice PDF in US Letter or A4 from the links at the top of the page. Type into it in any PDF reader or print it and fill it in by hand. It doesn't add up hours for you; the online template does.",
      },
      {
        question: "Can I bill by the hour?",
        answer:
          "Yes. Enter the hours as the quantity, hrs as the unit and your rate as the price. Totals are calculated as you type.",
      },
      {
        question: "Do I have to show sales tax?",
        answer:
          "No. Rename the tax label to Sales Tax and set a rate if you charge it, or set the rate to 0 for plain amounts. Hiding the tax columns only changes the layout, not the total. Whether your service is taxable depends on your state.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. There is no signup and no email step. Your details are saved in your own browser so the next invoice starts filled in.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It produces invoice PDFs and does not file, track or reconcile anything, and it makes no tax or compliance guarantees. Check the result against your own requirements.",
      },
    ],
  },
  "freelance-invoice-template": {
    slug: "freelance-invoice-template",
    metadata: {
      title: "Free Freelance Invoice Template - Fill In, Get a PDF",
      description:
        "A free freelance invoice template for designers, writers, developers and consultants. Bill in any of 122 currencies and download the PDF. No signup.",
      keywords:
        "freelance invoice template, freelancer invoice template, freelance invoice, freelance invoice generator, consulting invoice template, self employed invoice template, freelance writer invoice template, freelance designer invoice, freelance invoice pdf, blank freelance invoice pdf, printable freelance invoice template",
    },
    hero: {
      h1: "Free freelance invoice template",
      // violet-200
      h1Mark: {
        phrase: "freelance",
        type: "highlight",
        color: "rgb(221 214 254)",
      },
      subheading:
        "EasyInvoicePDF is a free freelance invoice template: bill a client for a project, a retainer or a month of hours. Your details stay saved in this browser, so the next invoice takes a minute.",
      ctaLabel: "Create a freelance invoice",
      ctaHref: APP_HREF,
      scene: "freelance-retainer-pdf",
      downloads: [
        {
          label: "Prefer a blank PDF to fill in or print?",
          files: [
            { label: "Download A4", href: BLANK_INVOICE_PDF_HREFS.a4 },
            {
              label: "Download US Letter",
              href: BLANK_INVOICE_PDF_HREFS.letter,
            },
          ],
        },
      ],
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "Details saved for next time",
        "122 currencies",
        "13 invoice languages",
        "No account",
      ],
      steps: {
        heading: "Built for the next invoice too",
        // violet-500
        headingMark: {
          phrase: "next",
          type: "circle",
          color: "rgb(139 92 246)",
        },
        lead: "A freelancer rarely sends one invoice. The tool keeps what stays the same between them.",
        items: [
          {
            label: "Saved for next time",
            title: "Next month starts filled in",
            body: "Your details, your clients and your last invoice are kept in this browser. Bump the number and the dates, and download. Export the lists to use them on another computer.",
            art: "freelance-saved",
          },
          {
            label: "Clients abroad",
            title: "Their currency, your language, or theirs",
            body: "Currency and language are separate settings. Euros with English labels for a client in Oslo, dollars for one in Ohio, from the same saved profile.",
            art: "freelance-abroad",
          },
          {
            label: "Get paid",
            title: "Tell them exactly how to pay",
            body: "Your account number and SWIFT/BIC for a wire, or a payment link as a QR code that prints on the invoice.",
            art: "freelance-get-paid",
          },
          {
            label: "Share a link",
            title: "A link instead of an attachment",
            body: "The invoice is compressed into the link itself, so no copy sits on a server. Your client opens it and sees the same PDF.",
            art: "freelance-share-link",
          },
        ],
      },
      stepsCta: {
        heading: "Set it up once",
        // violet-500, which also reads on the card's near-black
        headingMark: {
          phrase: "once",
          type: "box",
          color: "rgb(139 92 246)",
        },
        lead: "Fill in your details today. Every invoice after that takes a minute.",
      },
      feature: {
        heading: "A generator or an invoicing app?",
        lead: "Freelancers usually choose between a template file and an app with an account. Here is what changes with a free generator.",
        art: "freelance-comparison",
      },
      video: {
        heading: "Full demo: a freelance invoice",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "More for freelancers",
        cards: FREELANCE_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about freelance invoices",
        // violet-500
        headingMark: {
          phrase: "freelance invoices",
          type: "bracket",
          color: "rgb(139 92 246)",
        },
        lead: "What's free, where it's stored and what it doesn't do.",
      },
      closing: {
        heading: "Send your invoice now",
        // violet-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(221 214 254)",
        },
        lead: "Any client, any currency. Free, open source, no account.",
      },
    },
    relatedSlugs: FREELANCE_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Is the freelance invoice template really free?",
        answer:
          'Yes. There is no paid plan and no limit on invoices. There is no watermark across the invoice, only a small "Created with easyinvoicepdf.com" line in the footer. The source code is on GitHub under AGPL-3.0.',
      },
      {
        question: "Is there a blank freelance invoice template PDF?",
        answer:
          "Yes. Download a blank, fillable invoice PDF in A4 or US Letter from the links at the top of the page, then type into it or print it. The totals are yours to work out; the online template calculates them for you.",
      },
      {
        question: "Can I bill a client in another currency?",
        answer:
          "Yes. Pick any of the 122 currencies. The invoice language is a separate setting, so English labels work with euros, pounds or rupees.",
      },
      {
        question: "Does it work as a consulting invoice template?",
        answer:
          "Yes. Consulting invoices have the same parts: a line per engagement or block of hours, a service period, payment terms and a total.",
      },
      {
        question: "Where are my invoices stored?",
        answer:
          "In your own browser's storage. Nothing is uploaded, so clearing your browser data removes them. Download the PDFs you need to keep.",
      },
      {
        question: "Can it track whether a client paid?",
        answer:
          "No. It produces the invoice PDF and nothing more. Payment tracking and reminders belong to accounting software.",
      },
    ],
  },
  "proforma-invoice-generator": {
    slug: "proforma-invoice-generator",
    metadata: {
      title: "Free Proforma Invoice Template - Fill In, Download PDF",
      description:
        "A free proforma invoice template you fill in online. Title it Proforma Invoice, list the goods or services, quote the total and download the PDF. No signup.",
      keywords:
        "proforma invoice template, proforma invoice, proforma invoice generator, proforma invoice format, proforma invoice pdf, pro forma invoice, proforma invoice format in word, create proforma invoice online, proforma invoice maker",
    },
    hero: {
      h1: "Free proforma invoice template",
      // pink-500
      h1Mark: {
        phrase: "proforma",
        type: "underline",
        color: "rgb(236 72 153)",
      },
      subheading:
        "EasyInvoicePDF is a free proforma invoice template: send a buyer the expected cost before the work starts or the goods ship. Title it Proforma Invoice, fill in the lines and download the PDF.",
      ctaLabel: "Create a proforma invoice",
      ctaHref: STRIPE_TEMPLATE_PATHNAME,
      scene: "proforma-stripe-pdf",
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "Titled Proforma Invoice",
        "122 currencies",
        "Your own tax label",
        "No account",
      ],
      steps: {
        heading: "A proforma in four steps",
        // pink-200
        headingMark: {
          phrase: "four steps",
          type: "highlight",
          color: "rgb(251 207 232)",
        },
        lead: "There is no separate proforma mode. Two fields do the job, and the numbers carry over to the final invoice.",
        items: [
          {
            label: "Say Proforma",
            title: "Rename the title to Proforma Invoice",
            body: "On the Stripe-style template the invoice number label is the big title at the top. On the default template it sits beside the number, as Proforma Invoice No.",
            art: "proforma-title",
          },
          {
            label: "How long it holds",
            title: "Say how long the quote is valid",
            body: "The header notes print under the title on both templates. Use them for Valid for 30 days, or Not a tax invoice.",
            art: "proforma-validity",
          },
          {
            label: "Currency and tax",
            title: "Quote in the buyer's currency",
            body: "Any of 122 currencies. Show the tax so the buyer sees the full cost, labelled GST, VAT or Sales Tax.",
            art: "proforma-currency-tax",
          },
          {
            label: "Then the invoice",
            title: "Turn it into the final invoice",
            body: "Once the buyer confirms, change the label back to Invoice, take a number from your regular series, update the dates, and remove or replace proforma-only notes such as Not a tax invoice. Then download again.",
            art: "proforma-to-invoice",
          },
        ],
      },
      stepsCta: {
        heading: "Quote it before you bill it",
        // pink-500, which also reads on the card's near-black
        headingMark: {
          phrase: "before",
          type: "circle",
          color: "rgb(236 72 153)",
        },
        lead: "Rename the title, fill in the lines, download. No account.",
      },
      feature: {
        heading: "Proforma invoice vs tax invoice",
        lead: "The two look alike. What changes is when they're issued and what they prove.",
        art: "proforma-vs-tax-invoice",
      },
      video: {
        heading: "Full demo: a proforma invoice",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "After the quote",
        cards: PROFORMA_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about proforma invoices",
        // pink-500
        headingMark: {
          phrase: "proforma invoices",
          type: "bracket",
          color: "rgb(236 72 153)",
        },
        lead: "What it is, what it isn't, and the file format.",
      },
      closing: {
        heading: "Send the quote now",
        // pink-500
        headingMark: {
          phrase: "now",
          type: "box",
          color: "rgb(236 72 153)",
        },
        lead: "Proforma today, invoice later. Free, open source, no account.",
      },
    },
    relatedSlugs: PROFORMA_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Is a proforma invoice a legal invoice?",
        answer:
          "No. It is a preliminary document. It does not record a completed sale, and in most countries, India included, the buyer cannot claim input tax on it.",
      },
      {
        question: "Is there a proforma invoice template in Word or Excel?",
        answer:
          "Not here. This proforma invoice template is a form that produces a PDF, so the totals add up as you type and the layout never breaks. If your buyer needs an editable file, a Word template is the better fit.",
      },
      {
        question: "Should a proforma invoice include tax?",
        answer:
          "Usually yes, so the buyer sees the full expected cost. Rename the tax label to match your tax, such as GST, VAT or Sales Tax, and set the rate.",
      },
      {
        question: "Does a proforma invoice need its own number?",
        answer:
          "It is good practice. Many businesses use a separate series, such as PI-2026-001, so proformas never take a number from the tax invoice sequence.",
      },
      {
        question: "Can I write the proforma in another language?",
        answer:
          "Yes. The PDF can be printed in 13 languages, and the label you type replaces the default title in any of them.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. There is no signup and no email step. The PDF is built in your browser, so the quote never reaches a server.",
      },
    ],
  },
  "export-invoice-format": {
    slug: "export-invoice-format",
    metadata: {
      title: "Export Invoice Format for Services, Free PDF",
      description:
        "Invoice a foreign client from India in USD, EUR or GBP. Add the LUT declaration, your GSTIN and SAC code, then download the PDF. Free, no signup.",
      keywords:
        "export invoice format, export invoice, export invoice template, lut invoice format, export invoice format under lut, export of services invoice format, invoice for foreign client, invoice in usd from india, freelancer invoice format india, invoice format for freelancers",
    },
    hero: {
      h1: "Export invoice format for services from India",
      // orange-500, saffron
      h1Mark: {
        phrase: "for services",
        type: "underline",
        color: "rgb(249 115 22)",
      },
      subheading:
        "EasyInvoicePDF is a free export invoice generator for services from India: bill a client abroad in their currency, with the LUT declaration and your GSTIN on the page. No account, and nothing you type leaves your browser.",
      ctaLabel: "Create an export invoice",
      ctaHref: APP_HREF,
      scene: "export-usd-invoice",
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See what goes on it",
      proofPoints: [
        "122 currencies",
        "USD, EUR, GBP",
        "No account",
        "Free and open source",
      ],
      steps: {
        heading: "An export invoice in four fields",
        // orange-500
        headingMark: {
          phrase: "four fields",
          type: "circle",
          color: "rgb(249 115 22)",
        },
        lead: "The generator has no India-specific fields, but every label is yours to rename. These four are what a foreign client and your CA look for.",
        items: [
          {
            label: "Client's currency",
            title: "Bill in dollars, euros or pounds",
            body: "Pick the currency the contract names, from 122. The total and the amount in words print in it, so your client reads exactly what they owe.",
            art: "export-currency",
          },
          {
            label: "LUT declaration",
            title: "Say why no IGST is charged",
            body: "Exporting under a Letter of Undertaking? Put the declaration and your LUT reference in the header notes. They print under the invoice number.",
            art: "export-lut",
          },
          {
            label: "GSTIN and SAC",
            title: "Rename the labels to GSTIN and IGST",
            body: "Rename the seller's tax number label to GSTIN, and the tax label to IGST at 0%. There's no SAC column, so write the code in the item name.",
            art: "export-gstin-sac",
          },
          {
            label: "Get paid from abroad",
            title: "Bank details for the wire, or a QR code",
            body: "Add your account number and SWIFT/BIC. Paid through PayPal or Wise? Put the link in a QR code and your client's phone opens it.",
            art: "export-get-paid",
          },
        ],
      },
      stepsCta: {
        heading: "Your turn. Invoice your client abroad.",
        // orange-500, which also reads on the card's near-black
        headingMark: {
          phrase: "Your turn.",
          type: "box",
          color: "rgb(249 115 22)",
        },
        lead: "No account, no fee. Nothing you type leaves your browser.",
      },
      feature: {
        heading: "What it does not do",
        lead: "Better to know before you start. It's an invoice generator, not GST billing software.",
        art: "export-limits",
      },
      video: {
        heading: "Full demo: an export invoice",
        lead: "A whole invoice, filled in and downloaded, with no account.",
      },
      related: {
        heading: "More for invoicing abroad",
        cards: EXPORT_INVOICE_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about export invoices",
        // orange-500
        headingMark: {
          phrase: "export invoices",
          type: "bracket",
          color: "rgb(249 115 22)",
        },
        lead: "Currency, GST and what the tool leaves to your CA.",
      },
      closing: {
        heading: "Send your first export invoice today",
        // orange-200
        headingMark: {
          phrase: "today",
          type: "highlight",
          color: "rgb(254 215 170)",
        },
        lead: "No signup. Free and open source.",
      },
    },
    relatedSlugs: EXPORT_INVOICE_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Should an export invoice be in rupees or dollars?",
        answer:
          "Most freelancers bill in the client's currency, such as USD, and record the rupee value in their books. Use whatever the contract says.",
      },
      {
        question: "Do I charge GST to a foreign client?",
        answer:
          "Export of services is zero-rated. Export under an LUT and charge no IGST, or pay IGST and claim a refund. Check your case with your CA.",
      },
      {
        question: "Where does the LUT declaration go?",
        answer:
          "In the header notes field, which prints under the invoice number. Add your LUT reference number there too.",
      },
      {
        question: "Can I use this for domestic GST invoices?",
        answer:
          "Only with a single tax line, such as IGST on an interstate sale. There are no separate CGST and SGST columns.",
      },
      {
        question: "Is this a commercial invoice for shipping goods?",
        answer:
          "No. It has no fields for HS codes, ports, Incoterms or package weights. It's built for invoicing services.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It makes invoice PDFs. It doesn't file, track or reconcile anything, and makes no compliance guarantees.",
      },
    ],
  },
  "uk-invoice-template": {
    slug: "uk-invoice-template",
    metadata: {
      title: "Free UK Invoice Template & Generator - GBP, VAT, PDF",
      description:
        "A free UK invoice template for sole traders, freelancers and anyone billing a UK client. Pounds, UK dates, VAT at 20% or none, and an A4 PDF. No sign up.",
      keywords:
        "invoice template uk, uk invoice template, free invoice template uk, invoice generator uk, free invoice generator uk, self employed invoice template uk, sole trader invoice template, vat invoice template, freelance invoice template uk, uk invoice requirements, gbp invoice, reverse charge invoice",
      ogLocale: "en_GB",
    },
    hero: {
      h1: "Free UK invoice template",
      // blue-500
      h1Mark: {
        phrase: "UK invoice template",
        type: "underline",
        color: "rgb(59 130 246)",
      },
      subheading:
        "EasyInvoicePDF is a free UK invoice template: bill a client in pounds, with VAT or without it, dated the British way, on an A4 PDF. For sole traders, freelancers and anyone invoicing a UK client. No account, and nothing you type leaves your browser.",
      ctaLabel: "Create a UK invoice",
      ctaHref: APP_HREF,
      scene: "uk-vat-pdf",
      downloads: [
        {
          label: "Prefer a spreadsheet that adds up VAT?",
          files: [
            {
              label: "Download Excel (.xlsx)",
              href: OFFICE_INVOICE_TEMPLATE_HREFS.xlsx.uk,
            },
          ],
        },
        {
          label: "Prefer a Word document?",
          files: [
            {
              label: "Download Word (.docx)",
              href: OFFICE_INVOICE_TEMPLATE_HREFS.docx.uk,
            },
          ],
        },
        {
          label: "Prefer a blank PDF to fill in or print?",
          files: [
            { label: "Download A4", href: BLANK_INVOICE_PDF_HREFS.a4 },
            {
              label: "Download US Letter",
              href: BLANK_INVOICE_PDF_HREFS.letter,
            },
          ],
        },
      ],
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "GBP and UK dates",
        "VAT at 20%, 5% or none",
        "VAT number field",
        "A4 PDF",
        "No account",
      ],
      steps: {
        heading: "A UK invoice in four steps",
        // blue-200
        headingMark: {
          phrase: "four steps",
          type: "highlight",
          color: "rgb(191 219 254)",
        },
        lead: "Pounds in, a PDF out that a UK accounts team pays without a query.",
        items: [
          {
            label: "£ and DD/MM/YYYY",
            title: "Pounds, and dates a UK client reads",
            body: "Pick GBP and DD/MM/YYYY, so 03/04/2026 reads as 3 April, or D MMMM YYYY to write 20 March 2026. The default template prints 2,160.00 GBP; the Stripe-style one prints £2,160.00.",
            art: "uk-gbp-dates",
          },
          {
            label: "VAT",
            title: "VAT only if you're registered",
            body: "VAT-registered? Set the rate to 20% (or 5%) and fill in your VAT number; the PDF shows the rate, the VAT on each line and the total. Not registered? Set the rate to 0 and hide the VAT number.",
            art: "uk-vat",
          },
          {
            label: "Billing from abroad",
            title: "Invoicing a UK company from outside the UK",
            body: "For most business services the UK client accounts for the VAT under the reverse charge, so you charge none. Set the rate to 0, rename the tax number label to your own tax ID, and add the reverse-charge line in the notes.",
            art: "uk-reverse-charge",
          },
          {
            label: "Getting paid",
            title: "Sort code, account number, 30 days",
            body: "Put your sort code and account number (or IBAN from abroad) in the account number field, and set the payment due date. Your details stay in this browser, so next month starts filled in.",
            art: "uk-get-paid",
          },
        ],
      },
      stepsCta: {
        heading: "Send this month's invoice today",
        // blue-500, which also reads on the card's near-black
        headingMark: {
          phrase: "today",
          type: "circle",
          color: "rgb(59 130 246)",
        },
        lead: "Free, no account, and the same layout every month.",
      },
      feature: {
        heading: "What HMRC expects on an invoice",
        lead: "Each line is a field in the form. A VAT-registered business adds the second list.",
        art: "uk-hmrc-checklist",
      },
      video: {
        heading: "Full demo: an invoice in pounds",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "More for invoicing across borders",
        cards: UK_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about UK invoices",
        // blue-500
        headingMark: {
          phrase: "UK invoices",
          type: "bracket",
          color: "rgb(59 130 246)",
        },
        lead: "VAT, sole traders and clients abroad.",
      },
      closing: {
        heading: "Invoice in pounds now",
        // blue-500
        headingMark: {
          phrase: "now",
          type: "box",
          color: "rgb(59 130 246)",
        },
        lead: "GBP, UK dates and VAT if you need it. Free and open source.",
      },
    },
    relatedSlugs: UK_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "What should a UK invoice include?",
        answer:
          "A unique invoice number, your name or business name and address, the client's name and address, the date of issue, the date you supplied the goods or service, what you supplied with the amount for each line, and the total due. If you're VAT-registered, also your VAT number, the net price and VAT rate of each line, and the total VAT in pounds.",
      },
      {
        question: "How do I make an invoice in the UK for free?",
        answer:
          "Open the invoice generator, pick GBP and the DD/MM/YYYY date format, fill in your details, your client's and each line of work, and download the PDF. It's free, with no account, and nothing you type is uploaded.",
      },
      {
        question: "Do I have to add VAT to my invoices?",
        answer:
          "Only if you're VAT-registered, which includes registering voluntarily below the threshold. If you're not registered, you can't charge VAT: set the rate to 0 and hide the VAT number field. Hiding the tax columns only changes the layout; the total still includes any tax.",
      },
      {
        question: "Is this a sole trader or self-employed invoice template?",
        answer:
          "Yes. Put your own name and address as the seller, and your trading name too if you use one; your own name still has to appear. A sole trader has no company number to add. A limited company adds its registered name, company number and registered office.",
      },
      {
        question: "I'm outside the UK. Do I charge UK VAT?",
        answer:
          "For most services sold to a UK business, no: the client accounts for the VAT under the reverse charge. Set the rate to 0 and say so in the notes. Selling to consumers, or selling goods, has its own rules.",
      },
      {
        question: "Can it show 5% VAT, or different rates on different lines?",
        answer:
          "Yes. The rate is set per line, so one invoice can mix 20%, 5% and 0%. The PDF adds up the VAT for each rate.",
      },
      {
        question: "Is there a Word or Excel version?",
        answer:
          "Yes. Download the UK Excel file, which adds up the VAT on each line and the total for you, or the Word file, from the links at the top of the page. Both are A4; save the invoice as a PDF before you send it.",
      },
      {
        question: "Is there a blank UK invoice template PDF?",
        answer:
          "Yes. Download a blank, fillable A4 invoice from the links at the top of the page, then type into it in any PDF reader or print it. It doesn't add up VAT for you; the online template does.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. There is no signup and no email step. Your details are saved in your own browser so the next invoice starts filled in.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It produces invoice PDFs and does not file VAT returns, track payments or connect to HMRC, and it makes no tax guarantees. Check the result against your own requirements.",
      },
    ],
  },
  "us-invoice-template": {
    slug: "us-invoice-template",
    metadata: {
      title: "Free US Invoice Template (USA) - Bill Clients in USD",
      description:
        "A free US invoice template for anyone billing an American client, from the US or abroad. Dollars, MM/DD/YYYY dates, sales tax only if you charge it. No sign up.",
      keywords:
        "us invoice template, invoice template usa, american invoice template, invoice template united states, invoice for us client, invoice us client from abroad, how to invoice a us client, usd invoice template, invoice in usd, us letter invoice template, sales tax invoice template, w-8ben invoice",
    },
    hero: {
      h1: "Free US invoice template",
      // red-500
      h1Mark: {
        phrase: "US invoice template",
        type: "underline",
        color: "rgb(239 68 68)",
      },
      subheading:
        "EasyInvoicePDF is a free US invoice template: bill an American client in dollars, with US dates and sales tax only where it applies, whether you work in the US or abroad. No account, and nothing you type leaves your browser.",
      ctaLabel: "Create a US invoice",
      ctaHref: APP_HREF,
      scene: "us-usd-pdf",
      downloads: [
        {
          label: "Prefer a spreadsheet that adds up sales tax?",
          files: [
            {
              label: "Download Excel (.xlsx)",
              href: OFFICE_INVOICE_TEMPLATE_HREFS.xlsx.us,
            },
          ],
        },
        {
          label: "Prefer a Word document?",
          files: [
            {
              label: "Download Word (.docx)",
              href: OFFICE_INVOICE_TEMPLATE_HREFS.docx.us,
            },
          ],
        },
        {
          label: "Prefer a blank PDF to fill in or print?",
          files: [
            {
              label: "Download US Letter",
              href: BLANK_INVOICE_PDF_HREFS.letter,
            },
            { label: "Download A4", href: BLANK_INVOICE_PDF_HREFS.a4 },
          ],
        },
      ],
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "See how it works",
      proofPoints: [
        "USD and US dates",
        "Sales tax optional",
        "Blank PDF in US Letter",
        "No account",
      ],
      steps: {
        heading: "A US invoice in four steps",
        // orange-500
        headingMark: {
          phrase: "four steps",
          type: "circle",
          color: "rgb(249 115 22)",
        },
        lead: "Set it up once the way a US client reads it, then reuse it every month.",
        items: [
          {
            label: "$ and MM/DD/YYYY",
            title: "Dollars, and dates the US way round",
            body: "Pick USD and MM/DD/YYYY, so 04/03/2026 reads as April 3, or MMMM D, YYYY to write March 20, 2026. The default template prints 4,800.00 USD; the Stripe-style one prints $4,800.00.",
            art: "us-usd-dates",
          },
          {
            label: "Sales tax",
            title: "Sales tax, not VAT",
            body: "The US has no VAT. Rename the tax label to Sales Tax and set your rate if you collect it; many services aren't taxed, so 0 is common. Rules vary by state.",
            art: "us-sales-tax",
          },
          {
            label: "Billing from abroad",
            title: "Invoicing a US company from another country",
            body: "Bill in USD and show your own country's tax ID. Your W-8BEN (W-8BEN-E for a company) goes to the client, not on every invoice, and is renewed every three years. Most freelancers abroad add no US sales tax, but some states tax certain services, such as custom software, from remote sellers.",
            art: "us-from-abroad",
          },
          {
            label: "Getting paid",
            title: "ACH, wire and Net 30",
            body: "US clients usually pay by ACH or wire. Put your routing and account numbers, or your SWIFT code from abroad, in the account fields, and set a due date 30 days out.",
            art: "us-get-paid",
          },
        ],
      },
      stepsCta: {
        heading: "Get paid in dollars",
        // orange-500, which also reads on the card's near-black
        headingMark: {
          phrase: "dollars",
          type: "box",
          color: "rgb(249 115 22)",
        },
        lead: "Your details stay in this browser, so next month starts filled in.",
      },
      feature: {
        heading: "US invoice vs UK invoice",
        lead: "The same invoice, set up for each side of the Atlantic. Every row is a setting in the form.",
        art: "us-uk-comparison",
      },
      video: {
        heading: "Full demo: an invoice in dollars",
        lead: "A whole invoice, filled in and downloaded as a PDF, with no account.",
      },
      related: {
        heading: "More for invoicing across borders",
        cards: US_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about US invoices",
        // orange-500
        headingMark: {
          phrase: "US invoices",
          type: "bracket",
          color: "rgb(249 115 22)",
        },
        lead: "Sales tax, tax forms and getting paid from abroad.",
      },
      closing: {
        heading: "Bill your US client now",
        // orange-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(254 215 170)",
        },
        lead: "USD, US dates, totals added for you. Free and open source.",
      },
    },
    relatedSlugs: US_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Do I have to charge sales tax?",
        answer:
          "Only if your state taxes what you sell and you're registered to collect it. Many services aren't taxed. Rename the tax label to Sales Tax and set the rate, or set it to 0 for plain amounts.",
      },
      {
        question: "How do I invoice a US client from another country?",
        answer:
          "Bill in USD and show your own country's tax ID as the seller. Send the client a W-8BEN if you're an individual, or a W-8BEN-E for a company, so they know you're not a US taxpayer; it stays valid until the end of the third calendar year after you sign it. Most services billed from abroad carry no US sales tax, but it depends on the client's state, what you sell and how much you sell there, so check that state's rules.",
      },
      {
        question: "Do I need to put my SSN or EIN on the invoice?",
        answer:
          "No. A US contractor gives the client a tax ID on a W-9, not on the invoice. If you want an EIN shown, rename the tax number label to EIN and fill it in.",
      },
      {
        question: "Is there a US Letter invoice template?",
        answer:
          "Yes. Download a blank, fillable US Letter invoice from the links at the top of the page, then type into it in any PDF reader or print it. It doesn't add up totals for you; the online template does.",
      },
      {
        question: "Is there a Word or Excel version?",
        answer:
          "Yes. Download the US Excel file, which adds up each line, the sales tax and the total for you, or the Word file, from the links at the top of the page. Both are US Letter; save the invoice as a PDF before you send it.",
      },
      {
        question: "Do I need an account?",
        answer:
          "No. There is no signup and no email step. Your details are saved in your own browser so the next invoice starts filled in.",
      },
      {
        question: "Is this accounting software?",
        answer:
          "No. It produces invoice PDFs and does not file, track or reconcile anything, and it makes no tax or compliance guarantees. Check the result against your own requirements.",
      },
    ],
  },
  "invoice-template-excel": {
    slug: "invoice-template-excel",
    metadata: {
      title: "Free Excel Invoice Template That Calculates Totals - UK & US",
      description:
        "Download a free Excel invoice template that calculates the totals for you: quantity × price, VAT or sales tax, and the amount due. UK (A4) and US (Letter) versions. No sign up.",
      keywords:
        "invoice template excel, excel invoice template, free invoice template excel, invoice template xlsx, invoice format in excel, excel invoice template uk, vat invoice template excel, invoice template excel free download, simple invoice template excel, invoice spreadsheet template, sales tax invoice template excel",
    },
    hero: {
      h1: "Free invoice template for Excel",
      // green-600
      h1Mark: {
        phrase: "Excel",
        type: "underline",
        color: "rgb(22 163 74)",
      },
      subheading:
        "A spreadsheet invoice that calculates the totals for you: quantity × price on each line, VAT or sales tax, and the total. Pick the UK version (VAT, A4) or the US one (sales tax, Letter). It opens in Excel, Google Sheets, Numbers and LibreOffice.",
      fileButtons: {
        files: [
          {
            label: "Download for the UK",
            href: OFFICE_INVOICE_TEMPLATE_HREFS.xlsx.uk,
          },
          {
            label: "Download for the US",
            href: OFFICE_INVOICE_TEMPLATE_HREFS.xlsx.us,
          },
        ],
        note: "Excel .xlsx",
      },
      ctaLabel: "Fill it in online instead",
      ctaHref: APP_HREF,
      crossLink: {
        lead: "Want a Word document?",
        label: "Invoice template for Word",
        href: "/invoice-template-word",
      },
      fileArt: "excel-sheet",
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "How to use it",
      proofPoints: [
        "Formulas built in",
        "VAT or sales tax",
        "Excel, Sheets, Numbers",
        "No macros",
        "No sign up",
      ],
      steps: {
        heading: "An Excel invoice in four steps",
        // green-200
        headingMark: {
          phrase: "four steps",
          type: "highlight",
          color: "rgb(187 247 208)",
        },
        lead: "Type into the yellow cells. Everything else adds itself up.",
        items: [
          {
            label: "UK or US",
            title: "Download your country's version",
            body: "The UK file has a VAT rate and amount on every line, pounds and A4 print settings. The US file has one sales tax rate on the subtotal, dollars and Letter.",
            art: "office-files-xlsx",
          },
          {
            label: "Formulas",
            title: "Fill in the lines",
            body: "Type the quantity and price; each line's tax, the tax total and the amount due follow. There are 12 rows, and a row inserted inside the table is counted in the totals.",
            art: "excel-formulas",
          },
          {
            label: "Next month",
            title: "Copy the sheet, change the number",
            body: "Duplicate the tab for each invoice so your details carry over, then update the invoice number, the date and the lines. The due date sets itself 30 days out.",
            art: "excel-copy-sheet",
          },
          {
            label: "Sending",
            title: "Save it as a PDF",
            body: "File › Save As › PDF in Excel, or File › Download › PDF in Google Sheets. The print area is set to one page. Send the PDF, not the spreadsheet.",
            art: "office-save-pdf",
          },
        ],
      },
      stepsCta: {
        heading: "Rather skip the spreadsheet?",
        // green-600, which also reads on the card's near-black
        headingMark: {
          phrase: "skip",
          type: "box",
          color: "rgb(22 163 74)",
        },
        lead: "The online generator does the same maths and remembers your details. Free, no account.",
      },
      feature: {
        heading: "Excel file or the online generator",
        lead: "Both are free and both add up. Pick by how you like to work.",
        art: "excel-vs-online",
      },
      video: {
        heading: "The online version in one clip",
        lead: "A whole invoice filled in and downloaded as a PDF, for comparison.",
      },
      related: {
        heading: "More invoice templates",
        cards: EXCEL_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about the Excel template",
        // green-600
        headingMark: {
          phrase: "Excel template",
          type: "bracket",
          color: "rgb(22 163 74)",
        },
        lead: "Sheets, PDFs, rows and tax rates.",
      },
      closing: {
        heading: "Or invoice online now",
        // green-600
        headingMark: {
          phrase: "now",
          type: "circle",
          color: "rgb(22 163 74)",
        },
        lead: "A spreadsheet that adds up, or a PDF in a minute. Free and open source.",
      },
    },
    relatedSlugs: EXCEL_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "How do I create an invoice in Excel?",
        answer:
          "Download the UK or US version above and open it in Excel. Type your details, the client's and the lines into the yellow cells; the tax and the total work themselves out. Then use File › Save As › PDF and send the PDF.",
      },
      {
        question: "Does it work in Google Sheets?",
        answer:
          "Yes. Upload the file to Google Drive and open it with Google Sheets, where the formulas carry over, or copy the Sheet straight to your Drive from the Google Docs template page. It also opens in Numbers and LibreOffice Calc.",
      },
      {
        question: "How do I turn it into a PDF?",
        answer:
          "In Excel, File › Save As and pick PDF. In Google Sheets, File › Download › PDF. The print area is already set to the invoice, so you get one page.",
      },
      {
        question: "Can I add more lines?",
        answer:
          "Yes. Insert a row inside the table and copy the formulas down from the row above; the totals include it.",
      },
      {
        question: "I'm not VAT-registered. What do I change?",
        answer:
          "Set the VAT rate on each line to 0%, and delete the VAT number line. Or use the US version, which has one tax rate you can leave at 0%.",
      },
      {
        question: "How is the VAT worked out?",
        answer:
          "Per line: quantity × net price × rate, rounded to the penny. The VAT total adds up the lines, and the total due is the net total plus the VAT.",
      },
      {
        question: "Does it have macros?",
        answer:
          "No. It's a plain .xlsx with ordinary formulas, so it opens without a security prompt.",
      },
      {
        question: "Is it free?",
        answer:
          'Yes. No email, no account. The sheet carries a small "Made with easyinvoicepdf.com" line at the bottom, which you can delete.',
      },
      {
        question: "Is there a Word version?",
        answer:
          "Yes, on the Word invoice template page, in the same UK and US versions. Word doesn't add up a table, so you work out the totals yourself.",
      },
    ],
  },
  "invoice-template-word": {
    slug: "invoice-template-word",
    metadata: {
      title:
        "Free Invoice Template for Microsoft Word (.docx) - Blank, UK & US",
      description:
        "Download a simple, blank invoice template for Microsoft Word: your details, the client's, a table of work and payment details. UK (VAT, A4) and US (sales tax, Letter) versions. No sign up.",
      keywords:
        "invoice template word, word invoice template, free invoice template word, invoice format word, invoice format in word, word document invoice template, invoice template docx, simple invoice template word, invoice template word uk, invoice template microsoft word, blank invoice template word",
    },
    hero: {
      h1: "Free invoice template for Word",
      // blue-700
      h1Mark: {
        phrase: "Word",
        type: "underline",
        color: "rgb(29 78 216)",
      },
      subheading:
        "A simple, blank invoice for Microsoft Word: your details, the client's, a table of work and payment details. UK version with VAT on A4, US version with sales tax on Letter. It opens in Word, Google Docs, Pages and LibreOffice.",
      fileButtons: {
        files: [
          {
            label: "Download for the UK",
            href: OFFICE_INVOICE_TEMPLATE_HREFS.docx.uk,
          },
          {
            label: "Download for the US",
            href: OFFICE_INVOICE_TEMPLATE_HREFS.docx.us,
          },
        ],
        note: "Word .docx",
      },
      ctaLabel: "Fill it in online instead",
      ctaHref: APP_HREF,
      crossLink: {
        lead: "Want the totals worked out in a file?",
        label: "Invoice template for Excel",
        href: "/invoice-template-excel",
      },
      fileArt: "word-document",
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "How to use it",
      proofPoints: [
        ".docx for Word, Docs and Pages",
        "UK and US versions",
        "Editable layout",
        "No sign up",
      ],
      steps: {
        heading: "A Word invoice in four steps",
        // blue-700
        headingMark: {
          phrase: "four steps",
          type: "box",
          color: "rgb(29 78 216)",
        },
        lead: "Type over the text in square brackets, then save a PDF.",
        items: [
          {
            label: "UK or US",
            title: "Download your country's version",
            body: "UK: VAT column, VAT number, sort code, A4. US: one sales tax line, routing number, Letter.",
            art: "office-files-docx",
          },
          {
            label: "Your details",
            title: "Type over the brackets",
            body: "Replace each [bracketed] line with your own details and the client's. Add your logo with Insert › Pictures, and keep one filled-in copy to start from next time.",
            art: "word-brackets",
          },
          {
            label: "Totals",
            title: "Work out the totals",
            body: "Word doesn't add up a table, so check each amount and the total yourself. The Excel version does it for you.",
            art: "word-totals",
          },
          {
            label: "Sending",
            title: "Save it as a PDF",
            body: "File › Save As › PDF, so the client can't edit it and it looks the same on their screen as on yours.",
            art: "office-save-pdf",
          },
        ],
      },
      stepsCta: {
        heading: "Prefer to fill it in online?",
        // blue-700, which also reads on the card's near-black
        headingMark: {
          phrase: "online?",
          type: "circle",
          color: "rgb(29 78 216)",
        },
        lead: "Type the same invoice in your browser, see the totals worked out and download the PDF. Free, no account.",
      },
      feature: {
        heading: "Word or Excel template",
        lead: "Both are free, in UK and US versions. The difference is who does the maths.",
        art: "word-vs-excel",
      },
      video: {
        heading: "The online version in one clip",
        lead: "A whole invoice filled in and downloaded as a PDF, with the totals done for you.",
      },
      related: {
        heading: "More invoice templates",
        cards: WORD_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about the Word template",
        // blue-700
        headingMark: {
          phrase: "Word template",
          type: "bracket",
          color: "rgb(29 78 216)",
        },
        lead: "Google Docs, totals and logos.",
      },
      closing: {
        heading: "Or invoice online now",
        // blue-200
        headingMark: {
          phrase: "now",
          type: "highlight",
          color: "rgb(191 219 254)",
        },
        lead: "A Word file to fill in, or a PDF in a minute. Free and open source.",
      },
    },
    relatedSlugs: WORD_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "Is there an invoice template in Word?",
        answer:
          'Word has a few in File › New (search for "invoice"). This one is a blank .docx ready to fill in, in a UK version with VAT and a US version with sales tax, and it needs no Microsoft account.',
      },
      {
        question: "Can I open it in Google Docs?",
        answer:
          "Yes. Upload the .docx to Google Drive and open it with Google Docs, or copy the same invoice straight to your Drive from the Google Docs template page. It also opens in Pages and LibreOffice Writer.",
      },
      {
        question: "Does it calculate the total?",
        answer:
          "No. Word tables don't recalculate as you type, so the amounts and totals are left for you to fill in. The Excel version and the online generator add them up for you.",
      },
      {
        question: "Can I add my logo?",
        answer:
          "Yes. Click at the top of the page and use Insert › Pictures, then drag the picture where you want it.",
      },
      {
        question: "Can I add more lines?",
        answer:
          "Yes. Click in the last row of the table and press Tab, or right-click and insert a row below.",
      },
      {
        question: "Should I send the Word file?",
        answer:
          "Send a PDF. A .docx can look different on the client's computer and can be changed by mistake.",
      },
      {
        question: "Is it free?",
        answer:
          'Yes. No email, no account. The document carries a small "Made with easyinvoicepdf.com" line at the bottom, which you can delete.',
      },
    ],
  },
  "invoice-template-google-docs": {
    slug: "invoice-template-google-docs",
    metadata: {
      title: "Free Google Docs Invoice Template - Copy to Your Drive",
      description:
        "Copy a free, blank invoice template to your Google Drive and fill it in with Google Docs. US and UK versions, plus a Google Sheets version that adds up the totals.",
      keywords:
        "invoice template google docs, google docs invoice template, free invoice template google docs, simple invoice template google docs, blank invoice template google docs, google sheets invoice template, invoice template google sheets, google invoice template, invoice template google drive",
    },
    hero: {
      h1: "Free invoice template for Google Docs",
      // the blue of the Docs icon
      h1Mark: {
        phrase: "Google Docs",
        type: "underline",
        color: "rgb(66 133 244)",
      },
      subheading:
        "Copy a blank invoice to your Google Drive, type in your details and download it as a PDF. The US version has sales tax and prints on Letter; the UK version has VAT and prints on A4.",
      fileButtons: {
        files: [
          {
            label: "Copy the US template",
            href: GOOGLE_INVOICE_TEMPLATE_COPY_HREFS.document.us,
            googleCopyName: "google-doc-us",
          },
          {
            label: "Copy the UK template",
            href: GOOGLE_INVOICE_TEMPLATE_COPY_HREFS.document.uk,
            googleCopyName: "google-doc-uk",
          },
        ],
        note: "Opens Google Docs, which asks you to make a copy. You need a Google account.",
        alternative: {
          label: "Google Sheets version, which adds up the totals:",
          files: [
            {
              label: "Copy the US sheet",
              href: GOOGLE_INVOICE_TEMPLATE_COPY_HREFS.spreadsheets.us,
              googleCopyName: "google-sheet-us",
            },
            {
              label: "Copy the UK sheet",
              href: GOOGLE_INVOICE_TEMPLATE_COPY_HREFS.spreadsheets.uk,
              googleCopyName: "google-sheet-uk",
            },
          ],
        },
      },
      ctaLabel: "Fill it in online instead",
      ctaHref: APP_HREF,
      crossLink: {
        lead: "No Google account?",
        label: "Invoice template for Word",
        href: "/invoice-template-word",
      },
      fileArt: "google-document",
      heroVideo: {
        embedUrl: VIDEO_DEMO_HERO_YOUTUBE_URL,
        title: "EasyInvoicePDF: Full demo #invoice #oss #freelancelife",
        description:
          "A full walkthrough of filling in an invoice and downloading it as a PDF, without an account.",
        uploadDate: "2026-09-10T12:38:00-07:00",
        thumbnailUrl: "https://i.ytimg.com/vi/wkecHuXWLSQ/maxresdefault.jpg",
      },
    },
    story: {
      secondaryCtaLabel: "How to use it",
      proofPoints: [
        "Google Docs and Sheets",
        "US and UK versions",
        "Editable layout",
      ],
      steps: {
        heading: "A Google Docs invoice in four steps",
        // blue-200
        headingMark: {
          phrase: "four steps",
          type: "highlight",
          color: "rgb(191 219 254)",
        },
        lead: "Copy it once, then reuse your copy for every invoice.",
        items: [
          {
            label: "Your Drive",
            title: "Make your own copy",
            body: "Pick the US or UK version and press “Make a copy”. It's saved to your own Drive, and stays private until you share it.",
            art: "google-make-copy",
          },
          {
            label: "Your details",
            title: "Type over the brackets",
            body: "Replace each [bracketed] line with your own details and the client's. Add your logo with Insert › Image.",
            art: "google-doc-brackets",
          },
          {
            label: "Totals",
            title: "Work out the totals",
            body: "Google Docs doesn't add up a table, so type each amount and the total yourself. The Google Sheets version does it for you.",
            art: "google-doc-totals",
          },
          {
            label: "Sending",
            title: "Download it as a PDF",
            body: "File › Download › PDF Document, then attach the PDF to your email. The client can't change it by mistake, and doesn't need access to your Drive.",
            art: "google-download-pdf",
          },
        ],
      },
      stepsCta: {
        heading: "Don't want to copy a file?",
        // blue-500, which also reads on the card's near-black
        headingMark: {
          phrase: "copy a file?",
          type: "box",
          color: "rgb(59 130 246)",
        },
        lead: "Fill in a form and download the PDF, with the totals worked out for you. Free, no account.",
      },
      feature: {
        heading: "Google Docs or Google Sheets",
        lead: "Both are free, in US and UK versions. The difference is who does the math.",
        art: "google-docs-vs-sheets",
      },
      video: {
        heading: "The online version in one clip",
        lead: "A whole invoice filled in and downloaded as a PDF, with the totals done for you.",
      },
      related: {
        heading: "More invoice templates",
        cards: GOOGLE_DOCS_RELATED_CARDS,
      },
      faq: {
        heading: "Questions about the Google Docs template",
        // blue-500
        headingMark: {
          phrase: "Google Docs",
          type: "underline",
          color: "rgb(59 130 246)",
        },
        lead: "Copies, totals, logos and PDFs.",
      },
      closing: {
        heading: "Or invoice online now",
        // blue-500
        headingMark: {
          phrase: "now",
          type: "circle",
          color: "rgb(59 130 246)",
        },
        lead: "Fill in a form and download the PDF. Free and open source.",
      },
    },
    relatedSlugs: GOOGLE_DOCS_RELATED_CARDS.map(({ slug }) => {
      return slug;
    }),
    faq: [
      {
        question: "How do I make an invoice in Google Docs?",
        answer:
          "Copy the US or UK template above to your Drive. Type over the text in square brackets, fill in the lines and the totals, then use File › Download › PDF Document and send the PDF.",
      },
      {
        question: "Do I need a Google account?",
        answer:
          "Yes, to save a copy to your Drive. Without one, download the Word version, or fill in the invoice online, which needs no account.",
      },
      {
        question: "Can you see what I type?",
        answer:
          "No. The copy belongs to you and sits in your own Drive. Nobody else can open it unless you share it.",
      },
      {
        question: "Does it calculate the total?",
        answer:
          "The Google Docs version doesn't, because tables in Docs don't add up. The Google Sheets version does: type the quantity, price and tax rate, and the tax and the total follow.",
      },
      {
        question: "How do I turn it into a PDF?",
        answer:
          "File › Download › PDF Document in Google Docs, or File › Download › PDF in Google Sheets. If the sheet runs onto a second page, set the scale to “Fit to page” before you export.",
      },
      {
        question: "Can I add my logo?",
        answer:
          "Yes. Click at the top of the page and use Insert › Image, then drag a corner to resize it.",
      },
      {
        question: "How do I use it again next month?",
        answer:
          "Open your copy and use File › Make a copy, then change the invoice number, the dates and the lines. Your details carry over.",
      },
      {
        question: "Is it free?",
        answer:
          "Yes. There are two small lines about easyinvoicepdf.com at the bottom, which you can delete.",
      },
    ],
  },
} as const satisfies Record<SeoLandingSlug, SeoLandingDefinition>;
