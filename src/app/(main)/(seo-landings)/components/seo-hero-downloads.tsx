import { TrackClick } from "@/components/track-click";
import { cn } from "@/lib/utils";

import type {
  SeoLandingHeroDownloads,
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
