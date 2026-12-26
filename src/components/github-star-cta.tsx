"use client";

import { Star } from "lucide-react";

import { ButtonSnow } from "@/app/(main)/(app)/components/snow/button-snow";
import { SantaHat } from "@/app/(main)/(app)/components/snow/santa-hat";
import { useSnow } from "@/app/(main)/(app)/components/snow/use-snow";
import { GITHUB_URL } from "@/config";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { GithubIcon } from "./etc/github-logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

const handleStarClick = () => {
  trackEvent({ event: "github_star_cta_clicked" });
};

/**
 * The GitHub button in the corner of the editor. In winter it has snow settled along its
 * bottom, and the star that shows on hover wears a Santa hat.
 */
export function GitHubStarCTA({
  githubStarsLabel,
}: {
  /** The formatted star count ("1.1k", see `formatGithubStarCount`), empty to show none. */
  githubStarsLabel: string;
}) {
  const snow = useSnow();
  const isWinter = snow !== "unavailable";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "group relative isolate inline-flex h-8 items-center overflow-hidden rounded-full bg-black text-sm font-medium text-white shadow-sm shadow-black/10 transition-[transform,opacity] duration-200 ease-out hover:opacity-95 active:scale-[0.96] lg:h-9",
            isWinter
              ? "bg-gradient-to-b from-slate-900 to-[#1e3a5f]"
              : "bg-gradient-to-r from-stone-800 via-stone-900 to-stone-950",
          )}
          onClick={handleStarClick}
          aria-label="Star project on GitHub"
          data-testid="github-star-cta-button"
        >
          {isWinter ? <ButtonSnow /> : null}
          <span className="flex items-center gap-1.5 px-4">
            {/* Icon container with relative positioning for layered animation */}
            <span className="relative size-4">
              {/* GitHub icon - visible by default, fades out and shrinks on hover */}
              <GithubIcon className="absolute inset-0 size-4 fill-white transition-[opacity,transform,filter] duration-200 ease-out group-hover:scale-75 group-hover:opacity-0 group-hover:blur-[4px]" />
              {/* Star icon - hidden by default, scales up and fades in on hover to replace GitHub icon.
                  In winter it wears a Santa hat; both sit in one layer so they animate together */}
              <span className="absolute inset-0 scale-[0.25] opacity-0 blur-[4px] transition-[opacity,transform,filter] duration-200 ease-out group-hover:scale-100 group-hover:opacity-100 group-hover:blur-0">
                <Star className="block size-4 fill-yellow-400 text-yellow-400" />
                {/* The brim sits on the star's top point */}
                {isWinter ? (
                  <SantaHat className="absolute -top-1 left-[3px] size-2.5 -rotate-12" />
                ) : null}
              </span>
            </span>
            {githubStarsLabel ? (
              <>
                <span
                  className={cn(
                    "text-center text-sm font-medium tabular-nums text-slate-50",
                  )}
                >
                  {githubStarsLabel}
                </span>
              </>
            ) : (
              <span>Star on GitHub</span>
            )}
          </span>
        </a>
      </TooltipTrigger>
      <TooltipContent>
        <p className="flex items-center gap-1.5">
          <Star className="size-4 fill-yellow-400 text-yellow-500" />
          Star on GitHub
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
