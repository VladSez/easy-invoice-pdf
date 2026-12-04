import { type MetadataRoute } from "next";

import { OPEN_SOURCE_INVOICING_SLUG } from "@/app/(main)/(seo-landings)/open-source-invoicing-software/compared-tools";
import { SEO_LANDING_SLUGS } from "@/app/(main)/(seo-landings)/seo-landing-definitions";
import { APP_URL } from "@/config";
import { STRIPE_TEMPLATE_PATHNAME } from "@/utils/invoice-app-url";

import { getChangelogEntries } from "./(main)/changelog/utils";
import { SUPPORTED_I18N_LOCALES } from "./schema";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const changelogEntries = await getChangelogEntries();

  const sitemapEntries: MetadataRoute.Sitemap = [
    // Main app page (non-shared version)
    {
      url: `${APP_URL}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    // Stripe invoice template variant of the main app page
    {
      url: `${APP_URL}${STRIPE_TEMPLATE_PATHNAME}`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    // About pages in all languages
    ...SUPPORTED_I18N_LOCALES.map((locale) => {
      return {
        url: `${APP_URL}/${locale}/about`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 1,
      };
    }),
    // Changelog page
    {
      url: `${APP_URL}/changelog`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // How it works page
    {
      url: `${APP_URL}/how-it-works`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Changelog entries
    ...changelogEntries.map((entry) => {
      const lastModified = new Date(entry.metadata.date);

      return {
        url: `${APP_URL}/changelog/${entry.slug}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    }),
    // Terms of Service page
    {
      url: `${APP_URL}/tos`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Founder page
    {
      url: `${APP_URL}/founder`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Programmatic SEO landing pages
    ...SEO_LANDING_SLUGS.map((slug) => {
      return {
        url: `${APP_URL}/${slug}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 1,
      };
    }),
    // Comparison of open source invoicing tools
    {
      url: `${APP_URL}/${OPEN_SOURCE_INVOICING_SLUG}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    // llms.txt
    {
      url: `${APP_URL}/llms.txt`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  return sitemapEntries;
}
