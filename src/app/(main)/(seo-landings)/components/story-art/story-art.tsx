import type { ComponentType } from "react";

import {
  STORY_FEATURE_ART,
  STORY_HERO_FILE_ART,
  STORY_STEP_ART,
  type SeoStoryFeatureArt,
  type SeoStoryHeroFileArt,
  type SeoStoryStepArt,
} from "./story-art-registry";

/** The drawing beside one step, on the grey panel every step shares. */
export function StoryStepArt({ art }: { art: SeoStoryStepArt }) {
  const Art = STORY_STEP_ART[art];

  return (
    // relative: a step scene's replay button sits in this panel's top-right corner
    // data-nosnippet: the drawings hold sample names and placeholder numbers, which
    // should never be quoted in a search result's snippet (they still count for indexing)
    <div
      data-nosnippet
      className="relative flex justify-center rounded-3xl bg-[#eeeeec] p-5 sm:p-8 md:p-10"
    >
      <Art />
    </div>
  );
}

/**
 * A hero's drawing of a downloadable file, on the same grey panel as the app window it
 * replaces. Sample data, so kept out of search snippets like the other drawings.
 */
export function StoryHeroFileArt({ art }: { art: SeoStoryHeroFileArt }) {
  const Art = STORY_HERO_FILE_ART[art];

  return (
    <figure
      aria-hidden="true"
      data-nosnippet
      className="m-0 flex justify-center rounded-2xl bg-[#eeeeec] px-3 py-7 shadow-[inset_0_0_0_1px_rgba(0,0,0,.06)] md:px-12 md:py-14"
    >
      <Art />
    </figure>
  );
}

/**
 * The body of a story landing's own section. Unlike a step's drawing it sits on no
 * shared panel, since each page's section is shaped differently (a grid of cards, a
 * comparison, a checklist).
 */
export function StoryFeatureArt({ art }: { art: SeoStoryFeatureArt }) {
  const Art = FEATURE_ART_BY_KEY[art];

  return Art ? <Art /> : null;
}

/**
 * The feature drawings, typed wide. While no landing has a feature the registry is
 * empty and `art` is `never`, and indexing the registry itself would give `never` too,
 * which JSX refuses.
 */
const FEATURE_ART_BY_KEY: Partial<Record<string, ComponentType>> =
  STORY_FEATURE_ART;
