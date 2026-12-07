import type { Metadata } from "next";

import { SeoStoryLanding } from "@/app/(main)/(seo-landings)/components/seo-story-landing";
import {
  SEO_LANDING_DEFINITIONS,
  type SeoLandingDefinition,
  type SeoLandingSlug,
} from "@/app/(main)/(seo-landings)/seo-landing-definitions";
import { APP_URL, TWITTER_CREATOR } from "@/config";
import { OG_IMAGE_URL } from "@/lib/seo/site-entities";

export function buildSeoLandingMetadata(slug: SeoLandingSlug): Metadata {
  const definition = SEO_LANDING_DEFINITIONS[slug];

  if (!definition) {
    throw new Error(
      `\n\n🚨🚨🚨 [buildSeoLandingMetadata] SEO landing definition not found for slug: ____${slug}____ 🚨🚨🚨\n\n`,
    );
  }

  const pageUrl = `${APP_URL}/${definition.slug}`;

  // widened from the page's literal type, which has no `ogLocale` when the page sets none
  const { ogLocale = "en_US" }: SeoLandingDefinition["metadata"] =
    definition.metadata;

  const ogImage = OG_IMAGE_URL;

  return {
    title: definition.metadata.title,
    description: definition.metadata.description,
    keywords: definition.metadata.keywords,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: definition.metadata.title,
      description: definition.metadata.description,
      siteName: "EasyInvoicePDF.com | Free Invoice Generator",
      locale: ogLocale,
      type: "website",
      url: pageUrl,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: "EasyInvoicePDF.com - Free Invoice PDF Generator",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: definition.metadata.title,
      description: definition.metadata.description,
      creator: TWITTER_CREATOR,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: "EasyInvoicePDF.com - Free Invoice PDF Generator",
        },
      ],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
  };
}

export function SeoLandingRoutePage({ slug }: { slug: SeoLandingSlug }) {
  const definition = SEO_LANDING_DEFINITIONS[slug];

  if (!definition) {
    throw new Error(
      `\n\n🚨🚨🚨 [SeoLandingRoutePage] SEO landing definition not found for slug: ____${slug}____ 🚨🚨🚨\n\n`,
    );
  }

  return <SeoStoryLanding definition={definition} />;
}
