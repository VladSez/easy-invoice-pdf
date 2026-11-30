"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";

import type { InvoicePdfGeneratorProps } from "./invoice-pdf-generator";

/**
 * `InvoicePdfGenerator`, loaded in its own chunk.
 *
 * The PDF engine is the biggest script on the page. Imported statically, it had to
 * download, parse and run before the form could render; on a throttled phone the form
 * showed up ~8s in. Loaded here, the form renders as soon as its own code is in, and the
 * preview and download button fill in when the PDF arrives (they already handle "no PDF
 * yet": `url` starts out `null`, exactly as `usePDF()` itself starts).
 *
 * Its own module so unit tests can swap in the synchronous component.
 */
export const LazyInvoicePdfGenerator = dynamic(loadInvoicePdfGenerator, {
  // the whole app page is client-rendered, and react-pdf can't run on the server anyway
  ssr: false,
});

/**
 * Loads the generator, with one retry, and never rejects.
 *
 * A rejected chunk load would throw from the render of `LazyInvoicePdfGenerator` and take
 * the form down with it to the error page. When the engine was in the page's own chunk,
 * a failed download meant no page at all; as its own chunk it can fail alone (a dropped
 * connection mid-load), and then the form, the user's data and the saved invoice are all
 * fine, only the PDF is missing. So a second failure resolves to a stand-in that reports
 * it the way a failed render is reported: through `onInstanceChange`, which ends in the
 * "Error Generating PDF Document" toast that tells the user to reload.
 */
export async function loadInvoicePdfGenerator() {
  try {
    return await importInvoicePdfGenerator();
  } catch {
    try {
      // a chunk that failed once is fetched again: one blip shouldn't cost the PDF
      return await importInvoicePdfGenerator();
    } catch (error) {
      return createFailedInvoicePdfGenerator(error);
    }
  }
}

async function importInvoicePdfGenerator() {
  const mod = await import("./invoice-pdf-generator");

  return mod.InvoicePdfGenerator;
}

/**
 * A generator that renders nothing and reports the load failure as the PDF's error.
 */
function createFailedInvoicePdfGenerator(error: unknown) {
  const message = `The PDF engine failed to load: ${
    error instanceof Error ? error.message : String(error)
  }`;

  return function FailedInvoicePdfGenerator({
    onInstanceChange,
  }: InvoicePdfGeneratorProps) {
    useEffect(() => {
      onInstanceChange({
        loading: false,
        url: null,
        blob: null,
        error: message,
      });
    }, [onInstanceChange]);

    return null;
  };
}
