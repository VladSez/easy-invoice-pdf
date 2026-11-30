"use client";

import * as Sentry from "@sentry/nextjs";
import { createContext, useContext, useEffect, useRef, useState } from "react";

import type { InvoiceData } from "@/app/schema";
import { ErrorGeneratingPdfToast } from "@/components/ui/toasts/error-generating-pdf-toast";
import { trackEvent } from "@/lib/analytics/track-event";

import { LazyInvoicePdfGenerator } from "./lazy-invoice-pdf-generator";

/** The state of the single PDF render that every consumer on the page shares */
export interface InvoicePdfInstance {
  /** `true` while a new version of the PDF is being generated */
  loading: boolean;
  /** Blob URL of the latest generated PDF (used by the preview iframe and the download link) */
  url: string | null;
  /** The latest generated PDF itself */
  blob: Blob | null;
  error: string | null;
}

/**
 * What consumers see until the PDF engine has loaded: the same state `usePDF()` starts
 * in, so nothing downstream can tell the lazy load apart from the first render.
 */
const PENDING_INSTANCE: InvoicePdfInstance = {
  loading: false,
  url: null,
  blob: null,
  error: null,
};

const InvoicePdfInstanceContext = createContext<InvoicePdfInstance | undefined>(
  undefined,
);

interface InvoicePdfInstanceProviderProps {
  invoiceData: InvoiceData;
  qrCodeDataUrl: string;
  children: React.ReactNode;
}

/**
 * Generates the invoice PDF once and shares the result with everything that needs it:
 * the desktop preview, the mobile preview and the "Download PDF" button.
 *
 * `@react-pdf/renderer` keeps its `change` listeners in a module level registry, which means
 * every `usePDF()` / `<PDFViewer>` / `<BlobProvider>` on the page is notified whenever *any*
 * of the others commits. While the preview and the download button each owned an instance,
 * a single invoice edit made both of them render the very same PDF twice - and the preview
 * iframe visibly flickered as its blob URL was swapped for an identical one. Sharing one
 * instance removes the flicker and halves the rendering work.
 *
 * The `usePDF()` itself lives in `InvoicePdfGenerator`, a sibling of `children` loaded in
 * its own chunk, so the form never waits for the PDF engine. A sibling and not a wrapper:
 * swapping a fallback for the loaded wrapper would remount the whole form.
 */
export function InvoicePdfInstanceProvider({
  invoiceData,
  qrCodeDataUrl,
  children,
}: InvoicePdfInstanceProviderProps) {
  const [instance, setInstance] =
    useState<InvoicePdfInstance>(PENDING_INSTANCE);

  const { error } = instance;

  // Guards the error report so a failure is only announced once. A ref, not state:
  // nothing in the render output depends on it.
  const errorReportedRef = useRef(false);

  // Reporting the failure belongs next to the render that produced it: every consumer
  // reads the same error, so reporting it from one of them would tie the toast and the
  // Sentry event to whichever consumer happens to be mounted.
  useEffect(() => {
    // oxlint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- there is no event to hang this on: the error arrives from the lazy-loaded generator's `usePDF`, through this state
    if (!error || errorReportedRef.current) {
      return;
    }

    errorReportedRef.current = true;

    ErrorGeneratingPdfToast();

    trackEvent({ event: "error_generating_document_link", data: { error } });

    Sentry.captureException(error);
  }, [error]);

  return (
    <InvoicePdfInstanceContext.Provider value={instance}>
      <LazyInvoicePdfGenerator
        invoiceData={invoiceData}
        qrCodeDataUrl={qrCodeDataUrl}
        onInstanceChange={setInstance}
      />
      {children}
    </InvoicePdfInstanceContext.Provider>
  );
}

/**
 * Custom React hook to consume the PDF instance context for invoices.
 *
 * Must be used within an {@link InvoicePdfInstanceProvider}. Throws an error if used outside the provider.
 */
export function useInvoicePdfInstance() {
  const context = useContext(InvoicePdfInstanceContext);

  if (context === undefined) {
    throw new Error(
      "useInvoicePdfInstance must be used within an InvoicePdfInstanceProvider",
    );
  }

  return context;
}
