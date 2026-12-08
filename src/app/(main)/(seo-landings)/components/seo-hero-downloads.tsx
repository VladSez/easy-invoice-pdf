import { FileSpreadsheet, FileText } from "lucide-react";

import { TrackClick } from "@/components/track-click";
import { cn } from "@/lib/utils";

import type {
  SeoLandingHeroDownloads,
  SeoLandingHeroFileCard,
  SeoLandingSlug,
} from "../seo-landing-definitions";

interface SeoHeroDownloadsProps {
  downloads: SeoLandingHeroDownloads;
  /** The landing the links are on, sent with each download's click event. */
  slug: SeoLandingSlug;
  className?: string;
}

/**
 * The line of file links under a landing's hero CTA, for searchers who want a file
 * rather than the tool ("blank invoice pdf"). Shared by the article and story layouts.
 */
export function SeoHeroDownloads({
  downloads,
  slug,
  className,
}: SeoHeroDownloadsProps) {
  return (
    <p
      className={cn("text-pretty", className)}
      data-testid="seo-landing-hero-downloads"
    >
      {downloads.label}{" "}
      {downloads.files.map((file, index) => {
        return (
          <span key={file.href}>
            {index > 0 ? " · " : null}
            {/* a plain anchor: a route handler, not a page, and `download` saves the file
                instead of opening it */}
            <TrackClick
              event="seo_landing_file_downloaded"
              data={{
                slug,
                file: file.href.split("/").at(-1) ?? file.href,
              }}
            >
              <a
                href={file.href}
                download
                className="font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-600"
              >
                {file.label}
              </a>
            </TrackClick>
          </span>
        );
      })}
    </p>
  );
}

interface SeoHeroFileCardsProps {
  files: SeoLandingHeroFileCard[];
  /** The landing the cards are on, sent with each download's click event. */
  slug: SeoLandingSlug;
  className?: string;
}

/**
 * The hero's files as cards, ahead of the CTA, on landings that rank for a file format.
 * The same click event as the line of links above.
 */
export function SeoHeroFileCards({
  files,
  slug,
  className,
}: SeoHeroFileCardsProps) {
  return (
    <ul
      className={cn("grid max-w-[640px] gap-2.5 sm:grid-cols-2", className)}
      data-testid="seo-landing-hero-file-cards"
    >
      {files.map((file) => {
        const fileName = file.href.split("/").at(-1) ?? file.href;
        const Icon = fileName.endsWith(".xlsx") ? FileSpreadsheet : FileText;

        return (
          <li key={file.href}>
            <TrackClick
              event="seo_landing_file_downloaded"
              data={{ slug, file: fileName }}
            >
              <a
                href={file.href}
                download
                className="flex h-full items-center gap-3.5 rounded-[14px] border border-neutral-300 px-4 py-3.5 transition-colors hover:border-neutral-400 hover:bg-neutral-50"
              >
                <Icon
                  aria-hidden="true"
                  className="size-8 flex-none text-neutral-900"
                  strokeWidth={1.5}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-[15px] font-semibold">
                    {file.label}
                  </span>
                  <span className="text-[13px] text-neutral-600">
                    {file.detail}
                  </span>
                </span>
              </a>
            </TrackClick>
          </li>
        );
      })}
    </ul>
  );
}
