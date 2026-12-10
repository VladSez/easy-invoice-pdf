import type { Metadata } from "next";

import { APP_URL, TWITTER_CREATOR } from "@/config";
import { OG_IMAGE_URL } from "@/lib/seo/site-entities";

import { OPEN_SOURCE_INVOICING_MARKDOWN_PATH } from "./build-open-source-invoicing-markdown";
import {
  CHECKED_ON_ISO,
  OPEN_SOURCE_INVOICING_AUTHOR,
  OPEN_SOURCE_INVOICING_METADATA,
  OPEN_SOURCE_INVOICING_SLUG,
  PUBLISHED_ON_ISO,
} from "./compared-tools";
import { OpenSourceInvoicingLanding } from "./open-source-invoicing-landing";

const PAGE_URL = `${APP_URL}/${OPEN_SOURCE_INVOICING_SLUG}`;

const OG_IMAGES = [
  {
    url: OG_IMAGE_URL,
    width: 1200,
    height: 630,
    type: "image/png",
    alt: "EasyInvoicePDF.com - Free Invoice PDF Generator",
  },
];

export const metadata: Metadata = {
  title: OPEN_SOURCE_INVOICING_METADATA.title,
  description: OPEN_SOURCE_INVOICING_METADATA.description,
  keywords: OPEN_SOURCE_INVOICING_METADATA.keywords,
  authors: [
    {
      name: OPEN_SOURCE_INVOICING_AUTHOR.name,
      url: OPEN_SOURCE_INVOICING_AUTHOR.href,
    },
  ],
  alternates: {
    canonical: PAGE_URL,
    // the same article as Markdown, for readers and AI tools that prefer it
    types: {
      "text/markdown": `${APP_URL}${OPEN_SOURCE_INVOICING_MARKDOWN_PATH}`,
    },
  },
  openGraph: {
    title: OPEN_SOURCE_INVOICING_METADATA.title,
    description: OPEN_SOURCE_INVOICING_METADATA.description,
    siteName: "EasyInvoicePDF.com | Free Invoice Generator",
    locale: "en_US",
    type: "article",
    publishedTime: PUBLISHED_ON_ISO,
    modifiedTime: CHECKED_ON_ISO,
    authors: [OPEN_SOURCE_INVOICING_AUTHOR.name],
    url: PAGE_URL,
    images: OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: OPEN_SOURCE_INVOICING_METADATA.title,
    description: OPEN_SOURCE_INVOICING_METADATA.description,
    creator: TWITTER_CREATOR,
    images: OG_IMAGES,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function OpenSourceInvoicingSoftwarePage() {
  return <OpenSourceInvoicingLanding />;
}
