import type { OPEN_SOURCE_INVOICING_SLUG } from "../open-source-invoicing-software/compared-tools";
import type { SeoLandingSlug } from "../seo-landing-definitions";

interface SeoCtaClickEventParams {
  /** The landing the CTA is on: a story landing, or the open source comparison. */
  slug: SeoLandingSlug | typeof OPEN_SOURCE_INVOICING_SLUG;
  /**
   * Which of the landing's in-page CTAs was pressed. `scene` is the "Open app" link in
   * the card a story landing's hero drawing shows after its drawn buttons are pressed;
   * `table` is the app button at the foot of a comparison table's dark or lifted column.
   */
  position: "hero" | "inline" | "bottom" | "scene" | "table";
}

/**
 * The analytics event for a click on one of a landing's in-page CTAs, which open the app.
 *
 * `seo_sticky_cta_clicked` covers the sticky bar; together they show how many readers of a
 * landing go on to the generator, to set against `seo_landing_file_downloaded` on pages
 * that offer a file.
 */
export function seoCtaClickEvent({ slug, position }: SeoCtaClickEventParams) {
  return {
    event: "seo_landing_cta_clicked",
    data: { slug, position },
  } as const;
}
