import * as Sentry from "@sentry/nextjs";
import { cache } from "react";

import { env } from "@/env";
import { getGithubStarsCount } from "@/lib/github-stars-count";

/** How long a fetched star count is reused before the page is regenerated: one day. */
const ONE_DAY_IN_SECONDS = 86_400;

/**
 * The repository's star count, refreshed at most once a day. Only the invoice editor
 * (`/`, `/stripe-template`) and the about pages use it; every other page shows the
 * build-time count from `getGithubStarsCount` and stays fully static.
 *
 * The `revalidate` makes each page that calls this an ISR page with a 24-hour window
 * (Next.js takes the lowest revalidate in a route's tree). That stays cheap because Vercel
 * bills an ISR write only when the regenerated page differs, and the pages carry only the
 * formatted count (`formatGithubStarCount`), which changes every ~100 stars, not every star.
 *
 * Falls back to the build-time count when GitHub cannot be reached.
 */
export const fetchDailyGithubStarsCount = cache(async (): Promise<number> => {
  try {
    const res = await fetch(
      "https://api.github.com/repos/VladSez/easy-invoice-pdf",
      {
        headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}` },
        next: { revalidate: ONE_DAY_IN_SECONDS },
      },
    );

    if (!res.ok) {
      Sentry.captureException(
        new Error(
          `[fetchDailyGithubStarsCount] Failed to fetch GitHub stars, status: ${res.status}`,
        ),
      );

      return getGithubStarsCount();
    }

    const data = (await res.json()) as { stargazers_count?: number };

    return data.stargazers_count || getGithubStarsCount();
  } catch (error) {
    console.error(
      "[fetchDailyGithubStarsCount] Failed to fetch GitHub stars:",
      error,
    );

    Sentry.captureException(error);

    return getGithubStarsCount();
  }
});
