import type { ComponentType } from "react";

/**
 * One story landing's drawings, in a module of its own so pages can be drawn in
 * parallel without touching each other's files. `story-art-registry.ts` merges every
 * module, and a definition names a drawing by its key.
 *
 * Keys are global across modules (`story-art-registry.test.ts` fails on a repeat), so
 * prefer a page-specific name such as `german-glossary` over `glossary`.
 */
export interface StoryArtModule {
  /** The drawings beside the steps, named by a step's `art`. */
  steps: Record<string, ComponentType>;
  /**
   * What fills the hero's app window under the app's own header, named by
   * `hero.scene`. The window, the menu bar and the toast around it are shared.
   */
  heroScenes: Record<string, ComponentType>;
  /**
   * A hero picture of something other than the app, named by `hero.fileArt` and drawn
   * on the grey panel in place of the app window: the downloadable Word and Excel files.
   */
  heroFiles?: Record<string, ComponentType>;
  /** The body of the page's own section after the steps, named by `story.feature.art`. */
  features: Record<string, ComponentType>;
}
