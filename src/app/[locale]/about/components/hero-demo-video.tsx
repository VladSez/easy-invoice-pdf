"use client";

import { preload } from "react-dom";

import { AutoPlayVideo } from "@/components/video";
import { YouTubeEmbed } from "@/components/youtube-embed";
import {
  VIDEO_DEMO_FALLBACK_IMG,
  VIDEO_DEMO_HERO_YOUTUBE_URL,
  VIDEO_DEMO_URL,
} from "@/config";
import { useSupportsInlineVideo } from "@/hooks/use-supports-inline-video";
import { getOptimizedPosterSrc } from "@/lib/optimized-poster-src";

const VIDEO_DESCRIPTION =
  "How to create and download an invoice as a PDF in EasyInvoicePDF.com";

const HERO_POSTER_SRC = getOptimizedPosterSrc(VIDEO_DEMO_FALLBACK_IMG);

/**
 * The demo in the hero's browser frame: the self-hosted MP4 normally, and the demo
 * on YouTube on browsers that cannot play it inline (iOS 15 and older, where the
 * `<video>` sat on its poster and never started).
 *
 * Fills its positioned parent, like `AutoPlayVideo` does on its own.
 */
export function HeroDemoVideo() {
  const canPlayInlineVideo = useSupportsInlineVideo();

  // The poster is the page's largest paint on a phone. Found only in the `<video>` tag,
  // it waited behind the page's scripts at default priority and landed ~5s in on a
  // throttled phone; a high-priority preload in the head starts it with the CSS.
  preload(HERO_POSTER_SRC, { as: "image", fetchPriority: "high" });

  if (!canPlayInlineVideo) {
    return (
      <YouTubeEmbed
        src={VIDEO_DEMO_HERO_YOUTUBE_URL}
        title={VIDEO_DESCRIPTION}
        // the hero demo runs by itself on every other browser, and this clip stands
        // in for it — chrome-less and looping, like the MP4 it replaces
        autoPlay
        showControls={true}
        className="absolute left-0 top-0"
        testId="hero-about-page-video-youtube"
      />
    );
  }

  return (
    <AutoPlayVideo
      src={VIDEO_DEMO_URL}
      posterImg={HERO_POSTER_SRC}
      testId="hero-about-page-video"
      description={VIDEO_DESCRIPTION}
      // the browser frame is wide and short of the fold on a phone, where half of it is
      // never on screen at once; a sliver is enough to mean the demo is being looked at
      inViewThreshold={0.15}
      // this one is on screen at load, so waiting for the observer only delays the
      // fetch and leaves iOS a `<video>` with no resource to autoplay
      eager
    />
  );
}
