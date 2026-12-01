// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POSTHOG_E2E_DISABLED_STORAGE_KEY } from "../posthog-e2e-flags";

const posthogMock = vi.hoisted(() => {
  return { init: vi.fn(), capture: vi.fn() };
});

vi.mock("posthog-js", () => {
  return { posthog: posthogMock };
});

vi.mock("@sentry/nextjs", () => {
  return { captureException: vi.fn() };
});

vi.mock("@/env", () => {
  return { env: { NEXT_PUBLIC_POSTHOG_KEY: "phc_test" } };
});

describe("PostHog loading", () => {
  beforeEach(() => {
    // the loader memoizes its promise at module level, so each test gets a fresh copy
    vi.resetModules();

    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "production");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
    localStorage.clear();
    posthogMock.init.mockReset();
    posthogMock.capture.mockReset();
  });

  it("initializes PostHog once however many times it is loaded", async () => {
    const { loadPostHog } = await import("../posthog-client");

    await Promise.all([loadPostHog(), loadPostHog(), loadPostHog()]);

    expect(posthogMock.init).toHaveBeenCalledTimes(1);
  });

  it("sends an event tracked before PostHog loaded, stamped with when it happened", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));

    const { trackEvent } = await import("../track-event");

    trackEvent({ event: "download_invoice", data: { template: "stripe" } });

    // PostHog arrives later
    vi.setSystemTime(new Date("2026-12-01T10:00:05Z"));

    await vi.waitFor(() => {
      expect(posthogMock.capture).toHaveBeenCalledTimes(1);
    });

    expect(posthogMock.capture).toHaveBeenCalledWith(
      "download_invoice",
      { template: "stripe" },
      { timestamp: new Date("2026-12-01T10:00:00Z") },
    );
  });

  it("never loads PostHog outside production", async () => {
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "preview");

    const { schedulePostHogLoad } = await import("../posthog-client");
    const { trackEvent } = await import("../track-event");

    schedulePostHogLoad();
    trackEvent({ event: "download_invoice" });

    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(posthogMock.init).not.toHaveBeenCalled();
    expect(posthogMock.capture).not.toHaveBeenCalled();
  });

  it("never loads PostHog during an e2e run", async () => {
    localStorage.setItem(POSTHOG_E2E_DISABLED_STORAGE_KEY, "1");

    const { isPostHogEnabled } = await import("../posthog-client");

    expect(isPostHogEnabled()).toBe(false);
  });
});
