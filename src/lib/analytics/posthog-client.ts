import type { PostHog } from "posthog-js";

import { POSTHOG_E2E_DISABLED_STORAGE_KEY } from "@/lib/analytics/posthog-e2e-flags";
import { safeLocalStorageGetItem } from "@/lib/safe-local-storage";

/**
 * PostHog, loaded in its own chunk once the page is idle.
 *
 * Imported statically (from `instrumentation-client.ts` and `trackEvent`), the SDK was
 * ~106 KB gzipped of script that `instrumentation-client` runs before the app hydrates,
 * so on a slow phone the editor waited on it. Loaded here, it arrives after the page is
 * up; events tracked before that wait on the same promise and keep their own timestamp.
 */
let postHogPromise: Promise<PostHog> | null = null;

/**
 * Whether PostHog runs in this browser: production only (like the Umami script in
 * `root-document.tsx`), and never during an e2e run, which seeds
 * `POSTHOG_E2E_DISABLED_STORAGE_KEY` before the first page script runs.
 */
export function isPostHogEnabled() {
  return (
    typeof window !== "undefined" &&
    process.env.NEXT_PUBLIC_VERCEL_ENV === "production" &&
    safeLocalStorageGetItem(POSTHOG_E2E_DISABLED_STORAGE_KEY) !== "1"
  );
}

/**
 * Loads and initializes PostHog once; every call returns the same promise.
 *
 * Call only when `isPostHogEnabled()`.
 */
export function loadPostHog(): Promise<PostHog> {
  // the SDK and its config (`initPostHog`) travel together in the lazy chunk
  postHogPromise ??= import("./posthog-init").then(({ initPostHog }) => {
    return initPostHog();
  });

  // a chunk that failed to download (a dropped connection) is fetched again next time,
  // instead of every later event failing on the same rejected promise
  postHogPromise.catch(() => {
    postHogPromise = null;
  });

  return postHogPromise;
}

/**
 * Loads PostHog once the page has loaded and the main thread is idle, so it never
 * competes with the editor for the network or the CPU.
 */
export function schedulePostHogLoad() {
  if (!isPostHogEnabled()) return;

  if (document.readyState === "complete") {
    loadPostHogWhenIdle();

    return;
  }

  window.addEventListener("load", loadPostHogWhenIdle, { once: true });
}

/**
 * Loads PostHog when the main thread goes idle, or after `IDLE_LOAD_TIMEOUT_MS` at the
 * latest.
 */
function loadPostHogWhenIdle() {
  // Safari has no `requestIdleCallback`
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(
      () => {
        void loadPostHog();
      },
      // load within a few seconds even on a page that never goes idle
      { timeout: IDLE_LOAD_TIMEOUT_MS },
    );

    return;
  }

  setTimeout(() => {
    void loadPostHog();
  }, IDLE_LOAD_TIMEOUT_MS);
}

const IDLE_LOAD_TIMEOUT_MS = 3000;
