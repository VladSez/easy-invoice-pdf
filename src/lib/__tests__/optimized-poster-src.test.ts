import { describe, expect, it } from "vitest";

import { VIDEO_DEMO_FALLBACK_IMG } from "@/config";

import { getOptimizedPosterSrc } from "../optimized-poster-src";

describe("getOptimizedPosterSrc", () => {
  it("routes the poster through the image optimizer at one fixed size", () => {
    const optimized = new URL(
      getOptimizedPosterSrc(VIDEO_DEMO_FALLBACK_IMG),
      "https://easyinvoicepdf.com",
    );

    expect(optimized.pathname).toBe("/_next/image");

    expect(optimized.searchParams.get("url")).toBe(VIDEO_DEMO_FALLBACK_IMG);

    // the optimizer rejects widths outside `deviceSizes`/`imageSizes` and qualities
    // outside `images.qualities`, so a typo here is a broken poster in production
    expect(optimized.searchParams.get("w")).toBe("1200");

    expect(optimized.searchParams.get("q")).toBe("75");
  });
});
