import * as Sentry from "@sentry/nextjs";
import { afterAll, describe, expect, it } from "vitest";

import { SENTRY_SHARED_INIT_OPTIONS } from "../sentry-init-options";

const TOKEN = "123456:AAF-secret_token";
const API_URL = `https://api.telegram.org/bot${TOKEN}/sendMessage`;

/**
 * Runs the real SDK with our options and a transport that keeps what would be sent,
 * because the redaction relies on what Sentry does between our two hooks: it copies
 * and trims the recorded breadcrumbs before `beforeSend` sees them.
 */
describe("Sentry redaction with the real SDK", () => {
  afterAll(async () => {
    await Sentry.close();
  });

  it("sends a console breadcrumb without the bot token and leaves the logged object alone", async () => {
    const sent: string[] = [];

    Sentry.init({
      ...SENTRY_SHARED_INIT_OPTIONS,
      dsn: "https://key@o1.ingest.sentry.io/1",
      transport: () => {
        return {
          send: (envelope: unknown) => {
            sent.push(JSON.stringify(envelope));
            return Promise.resolve({});
          },
          flush: () => {
            return Promise.resolve(true);
          },
        };
      },
    });

    const logged: Record<string, unknown> = { request: { url: API_URL } };
    let deepest = logged;
    for (let depth = 0; depth < 20_000; depth++) {
      const child = {};
      deepest.child = child;
      deepest = child;
    }

    Sentry.addBreadcrumb({
      category: "console",
      message: `logged for ${API_URL}`,
      data: { arguments: [logged, API_URL], logger: "console" },
    });
    Sentry.captureException(new Error("captured after the log"));
    await Sentry.flush(2000);

    const payload = sent.find((envelope) => {
      return envelope.includes("captured after the log");
    });

    expect(payload).toContain(
      "logged for https://api.telegram.org/bot[Filtered]",
    );
    expect(payload).not.toContain("secret_token/");
    expect(logged.request).toEqual({ url: API_URL });
  });
});
