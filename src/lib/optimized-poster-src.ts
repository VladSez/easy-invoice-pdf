/**
 * Width the posters are resized to. The widest frame they fill is the about page's hero
 * at about 1100 CSS px on desktop; on a phone the frame is ~400 CSS px at 2-3x, so 1200
 * covers both without a second size. Must be one of Next's `deviceSizes`/`imageSizes`,
 * or the optimizer rejects the request.
 */
const POSTER_WIDTH = 1200;

/** Must be in `images.qualities` (Next 16 defaults it to `[75]`). */
const POSTER_QUALITY = 75;

/**
 * The URL of a video poster as resized WebP from Next's image optimizer, instead of the
 * original PNG.
 *
 * A `poster` attribute, or a plain `<img>` standing in for a player, gets one URL and no
 * `srcset`, so `next/image` itself doesn't fit. `getImageProps` doesn't either: its
 * `src` is always the largest candidate of the `srcset` it builds (3840px here). So
 * this builds the default loader's URL for one fixed width directly.
 *
 * The host must be allowed in `images.remotePatterns` in `next.config.mjs`.
 */
export function getOptimizedPosterSrc(src: string) {
  const params = new URLSearchParams({
    url: src,
    w: String(POSTER_WIDTH),
    q: String(POSTER_QUALITY),
  });

  return `/_next/image?${params.toString()}`;
}
