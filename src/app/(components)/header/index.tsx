import type { Locale } from "next-intl";

import { HeaderClient } from "@/app/(components)/header/header.client";
import { fetchDailyGithubStarsCount } from "@/lib/fetch-daily-github-stars-count";
import { getGithubStarsCount } from "@/lib/github-stars-count";
import { formatGithubStarCount } from "@/utils/number-formatter";

export interface HeaderProps {
  locale: Locale;
  translations: {
    navLinks: {
      home: string;
      features: string;
      faq: string;
      github: string;
      githubCTA: string;
      tagline: string;
    };
    switchLanguageText: string;
    goToAppText: string;
    startInvoicingButtonText: string;
    howItWorksLinkText: string;
    changelogLinkText: string;
    termsOfServiceLinkText: string;
  };
  hideLanguageSwitcher?: boolean;
}

/**
 * Header server component: reads the GitHub star count and renders the header with it,
 * formatted, so the exact number never reaches the client payload.
 * @param props.locale - Current locale for language/region
 * @param props.translations - Translation object for current locale
 * @param props.hideLanguageSwitcher - Optional flag to hide language switcher
 * @param props.refreshStarsDaily - Show a star count refreshed once a day instead of the
 * build-time one. This makes the page an ISR page with a 24-hour window, so only the about
 * pages set it; everywhere else the header leaves the page fully static.
 * @returns Rendered header with GitHub stars count
 */
export async function Header({
  refreshStarsDaily = false,
  ...props
}: Omit<HeaderProps, "translations" | "locale" | "hideLanguageSwitcher"> & {
  translations?: HeaderProps["translations"];
  locale?: HeaderProps["locale"];
  hideLanguageSwitcher?: HeaderProps["hideLanguageSwitcher"];
  refreshStarsDaily?: boolean;
}) {
  const githubStarsCount = refreshStarsDaily
    ? await fetchDailyGithubStarsCount()
    : getGithubStarsCount();

  return (
    <HeaderClient
      {...props}
      githubStarsLabel={formatGithubStarCount(githubStarsCount)}
    />
  );
}
