"use client";

import * as Sentry from "@sentry/nextjs";
import * as z from "zod";

import { isPostHogEnabled, loadPostHog } from "@/lib/analytics/posthog-client";

type TrackEventData = Record<string, string | number | boolean | undefined>;

interface TrackEventOptions {
  /** Event name, identical in Umami and PostHog so the two dashboards line up. */
  event: string;
  /** Event properties: Umami event data, PostHog event properties. */
  data?: TrackEventData;
}

declare global {
  interface Window {
    umami?: {
      track: (eventName: string, options?: { data?: TrackEventData }) => void;
    };
  }
}

// Umami rejects longer names: https://umami.is/docs/track-events
const eventNameSchema = z.string().min(1).max(50);

const UMAMI_ERROR_EVENT = "error_tracking_umami_event";

/**
 * Sends a custom event to both Umami and PostHog while the two run side by side.
 *
 * Both only load in production (Umami's script in `root-document.tsx`, PostHog through
 * `posthog-client.ts`), so everywhere else this is a no-op.
 */
export function trackEvent({ event, data }: TrackEventOptions) {
  if (typeof window === "undefined") return;

  const parsedName = eventNameSchema.safeParse(event);

  if (!parsedName.success) {
    Sentry.captureException(parsedName.error);
    console.error("Invalid event name:", parsedName.error.issues[0].message);

    return;
  }

  try {
    window.umami?.track(event, { data });
  } catch (error) {
    console.error("Failed to track Umami event:", error);
    Sentry.captureException(error);

    // A failing Umami would fail this report too, so it is sent at most once.
    if (error instanceof Error && event !== UMAMI_ERROR_EVENT) {
      trackEvent({
        event: UMAMI_ERROR_EVENT,
        data: { error: error.message },
      });
    }
  }

  if (!isPostHogEnabled()) return;

  // PostHog loads once the page is idle; an event from before that waits for it, stamped
  // with the moment it happened rather than the moment PostHog arrived.
  const timestamp = new Date();

  loadPostHog()
    .then((posthog) => {
      posthog.capture(event, data, { timestamp });
    })
    .catch((error: unknown) => {
      console.error("Failed to track PostHog event:", error);
      Sentry.captureException(error);
    });
}
