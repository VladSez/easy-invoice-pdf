import { type MetadataRoute } from "next";

import {
  CHECKED_ON_ISO,
  OPEN_SOURCE_INVOICING_SLUG,
} from "@/app/(main)/(seo-landings)/open-source-invoicing-software/compared-tools";
import { SEO_LANDING_SLUGS } from "@/app/(main)/(seo-landings)/seo-landing-definitions";
import { APP_URL } from "@/config";
import { STRIPE_TEMPLATE_PATHNAME } from "@/utils/invoice-app-url";

import { getChangelogEntries } from "./(main)/changelog/utils";
import { SUPPORTED_I18N_LOCALES } from "./schema";

/**
 * Every public page, with `lastModified` only where the page carries a real date: the
 * changelog posts, the changelog index (its newest post) and the open source invoicing
 * guide (the day its facts were checked).
 *
 * The other pages have no date of their own, so they leave it out. Stamping them with the
 * build time made every page look changed on every deploy, and Google ignores a lastmod it
 * learns is unreliable, which hides the pages that really are new or updated.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const changelogEntries = await getChangelogEntries();
  const newestChangelogDate = getNewestDate(
    changelogEntries.map((entry) => {
      return entry.metadata.date;
    }),
  );

  const sitemapEntries: MetadataRoute.Sitemap = [
    // Main app page (non-shared version)
    {
      url: `${APP_URL}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    // Stripe invoice template variant of the main app page
    {
      url: `${APP_URL}${STRIPE_TEMPLATE_PATHNAME}`,
      changeFrequency: "daily",
      priority: 1,
    },
    // About pages in all languages
    ...SUPPORTED_I18N_LOCALES.map((locale) => {
      return {
        url: `${APP_URL}/${locale}/about`,
        changeFrequency: "weekly" as const,
        priority: 1,
      };
    }),
    // Changelog page
    {
      url: `${APP_URL}/changelog`,
      ...(newestChangelogDate ? { lastModified: newestChangelogDate } : {}),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // How it works page
    {
      url: `${APP_URL}/how-it-works`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Changelog entries
    ...changelogEntries.map((entry) => {
      return {
        url: `${APP_URL}/changelog/${entry.slug}`,
        lastModified: new Date(entry.metadata.date),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    }),
    // Terms of Service page
    {
      url: `${APP_URL}/tos`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Founder page
    {
      url: `${APP_URL}/founder`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Programmatic SEO landing pages
    ...SEO_LANDING_SLUGS.map((slug) => {
      return {
        url: `${APP_URL}/${slug}`,
        changeFrequency: "weekly" as const,
        priority: 1,
      };
    }),
    // Comparison of open source invoicing tools
    {
      url: `${APP_URL}/${OPEN_SOURCE_INVOICING_SLUG}`,
      lastModified: new Date(CHECKED_ON_ISO),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    // llms.txt
    {
      url: `${APP_URL}/llms.txt`,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  return sitemapEntries;
}

/** The latest of the given dates, or `undefined` when there are none. */
function getNewestDate(dates: readonly (string | Date)[]) {
  const times = dates
    .map((date) => {
      return new Date(date).getTime();
    })
    .filter((time) => {
      return !Number.isNaN(time);
    });

  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}
