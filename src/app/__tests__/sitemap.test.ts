import { describe, expect, it, vi } from "vitest";

import {
  CHECKED_ON_ISO,
  OPEN_SOURCE_INVOICING_SLUG,
} from "@/app/(main)/(seo-landings)/open-source-invoicing-software/compared-tools";
import { APP_URL } from "@/config";

import sitemap from "../sitemap";

// the real loader imports MDX, which vitest can't compile; two posts, oldest first
vi.mock("../(main)/changelog/utils", () => {
  return {
    getChangelogEntries: () => {
      return Promise.resolve([
        { slug: "older-post", metadata: { date: "2026-09-04" } },
        { slug: "newer-post", metadata: { date: "2026-11-23" } },
      ]);
    },
  };
});

describe("sitemap", () => {
  it("never stamps a page with the build time", async () => {
    const before = Date.now();
    const entries = await sitemap();

    const datedTimes = entries
      .map((entry) => {
        return entry.lastModified;
      })
      .filter((lastModified) => {
        return lastModified !== undefined;
      })
      .map((lastModified) => {
        return new Date(lastModified).getTime();
      });

    expect(datedTimes.length).toBeGreaterThan(0);
    expect(Math.max(...datedTimes)).toBeLessThan(before);
  });

  it("dates the changelog posts and the index by the posts themselves", async () => {
    const entries = await sitemap();

    expect(findEntry({ entries, path: "/changelog/older-post" })).toEqual(
      new Date("2026-09-04"),
    );
    expect(findEntry({ entries, path: "/changelog" })).toEqual(
      new Date("2026-11-23"),
    );
  });

  it("dates the open source invoicing guide by the day its facts were checked", async () => {
    const entries = await sitemap();

    expect(
      findEntry({ entries, path: `/${OPEN_SOURCE_INVOICING_SLUG}` }),
    ).toEqual(new Date(CHECKED_ON_ISO));
  });

  it("leaves the date off pages that have none of their own", async () => {
    const entries = await sitemap();

    expect(findEntry({ entries, path: "/" })).toBeUndefined();
    expect(findEntry({ entries, path: "/how-it-works" })).toBeUndefined();
  });
});

interface FindEntryOptions {
  /** The sitemap's entries. */
  entries: Awaited<ReturnType<typeof sitemap>>;
  /** The page's path, starting with a slash. */
  path: string;
}

/** The `lastModified` of the entry for `path`; fails the test when there is no entry. */
function findEntry({ entries, path }: FindEntryOptions) {
  const entry = entries.find((candidate) => {
    return candidate.url === `${APP_URL}${path}`;
  });

  expect(entry, `no sitemap entry for ${path}`).toBeDefined();

  return entry?.lastModified;
}
