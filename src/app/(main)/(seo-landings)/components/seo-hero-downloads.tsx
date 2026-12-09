import { Download } from "lucide-react";

import { TrackClick } from "@/components/track-click";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type {
  SeoLandingHeroDownloads,
  SeoLandingHeroFileButtons,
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

interface SeoHeroFileButtonsProps {
  fileButtons: SeoLandingHeroFileButtons;
  /** The landing the buttons are on, sent with each download's click event. */
  slug: SeoLandingSlug;
  className?: string;
}

/**
 * The hero's files as buttons, ahead of the CTA, on landings that rank for a file format,
 * with a line under them on how the files differ. The same click event as the line of
 * links above.
 */
export function SeoHeroFileButtons({
  fileButtons,
  slug,
  className,
}: SeoHeroFileButtonsProps) {
  return (
    <div className={className} data-testid="seo-landing-hero-file-buttons">
      <ul className="flex flex-col gap-2 sm:flex-row">
        {fileButtons.files.map((file) => {
          return (
            <li key={file.href}>
              <TrackClick
                event="seo_landing_file_downloaded"
                data={{ slug, file: file.href.split("/").at(-1) ?? file.href }}
              >
                <Button
                  variant="secondary"
                  className="h-11 w-full gap-2 rounded-[10px] px-5 text-[15px] font-medium shadow-none sm:w-auto"
                  asChild
                >
                  {/* a plain anchor: a static file, and `download` saves it instead of
                      opening it */}
                  <a href={file.href} download>
                    <Download aria-hidden="true" className="size-4" />
                    {file.label}
                  </a>
                </Button>
              </TrackClick>
            </li>
          );
        })}
      </ul>
      <p className="mt-2.5 text-pretty text-sm text-neutral-600">
        {fileButtons.note}
      </p>
    </div>
  );
}
