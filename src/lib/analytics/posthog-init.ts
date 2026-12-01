import { type PostHog, posthog } from "posthog-js";

import { env } from "@/env";
import { scrubPostHogEvent } from "@/lib/analytics/scrub-posthog-event";
import { SENSITIVE_QUERY_PARAMS } from "@/lib/sentry/scrub-sensitive-url-params";

/**
 * Initializes PostHog. Only ever imported dynamically, by `loadPostHog` in
 * `posthog-client.ts`, so the SDK and this config stay out of the page's first download.
 */
export function initPostHog(): PostHog {
  posthog.init(env.NEXT_PUBLIC_POSTHOG_KEY, {
    // same-origin proxy, see the `/relay` rewrites in next.config.mjs
    api_host: "/relay",
    ui_host: "https://eu.posthog.com",
    defaults: "2026-08-30",
    // No cookies or storage: PostHog derives the visitor id server-side, so there is no
    // consent banner, as with Umami. Requires cookieless mode on in the project settings,
    // or PostHog drops every event.
    cookieless_mode: "always",
    disable_session_recording: true,
    // PostHog won't show surveys in cookieless mode without consent; turning them on
    // means a consent banner and `cookieless_mode: "on_reject"`.
    disable_surveys: true,
    // overrides the project setting, so heatmaps stay on regardless of what it says
    capture_heatmaps: true,
    // `?data=` holds the whole invoice of a shared link. Masking it at the source covers
    // what `before_send` never sees, such as the person properties on `/flags` requests;
    // `before_send` covers what masking misses, such as heatmap data keyed by page URL.
    mask_personal_data_properties: true,
    custom_personal_data_properties: [...SENSITIVE_QUERY_PARAMS],
    before_send: scrubPostHogEvent,
  });

  return posthog;
}
