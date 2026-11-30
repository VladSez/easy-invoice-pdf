"use client";

import dynamic from "next/dynamic";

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
export const LazyInvoicePdfGenerator = dynamic(
  () => {
    return import("./invoice-pdf-generator").then((mod) => {
      return mod.InvoicePdfGenerator;
    });
  },
  // the whole app page is client-rendered, and react-pdf can't run on the server anyway
  { ssr: false },
);
