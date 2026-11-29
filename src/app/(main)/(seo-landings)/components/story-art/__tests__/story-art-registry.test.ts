import { describe, expect, it } from "vitest";

import { STORY_ART_MODULES } from "../story-art-registry";

/**
 * The registry spreads every page's module into one object per kind, so two modules
 * using the same key would silently leave one page drawing the other's art.
 */
describe("story art registry", () => {
  it.each(["steps", "heroScenes", "features"] as const)(
    "has no %s key in more than one page's module",
    (kind) => {
      const keys = STORY_ART_MODULES.flatMap((module) => {
        return Object.keys(module[kind]);
      });

      expect(keys).toHaveLength(new Set(keys).size);
    },
  );
});
