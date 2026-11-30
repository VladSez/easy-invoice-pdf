"use client";

import { usePDF } from "@react-pdf/renderer/lib/react-pdf.browser";
import { useEffect, useMemo } from "react";

import { InvoicePdfTemplate } from "@/app/(main)/(app)/components/invoice-templates/invoice-pdf-default-template";
import { StripeInvoicePdfTemplate } from "@/app/(main)/(app)/components/invoice-templates/invoice-pdf-stripe-template";
import type { InvoiceData } from "@/app/schema";

import type { InvoicePdfInstance } from "./invoice-pdf-instance-context";

export interface InvoicePdfGeneratorProps {
  invoiceData: InvoiceData;
  qrCodeDataUrl: string;
  /** Receives every new state of the render: loading, then the blob and its URL, or the error. */
  onInstanceChange: (instance: InvoicePdfInstance) => void;
}

// Render the appropriate template based on the selected template
const renderTemplate = (invoiceData: InvoiceData, qrCodeDataUrl: string) => {
  switch (invoiceData.template) {
    case "stripe":
      return (
        <StripeInvoicePdfTemplate
          invoiceData={invoiceData}
          qrCodeDataUrl={qrCodeDataUrl}
        />
      );
    // listed explicitly so `switch-exhaustiveness-check` covers the union;
    // `default` also catches anything unexpected at runtime
    // oxlint-disable-next-line unicorn/no-useless-switch-case
    case "default":
    default:
      return (
        <InvoicePdfTemplate
          invoiceData={invoiceData}
          qrCodeDataUrl={qrCodeDataUrl}
        />
      );
  }
};

/**
 * The page's one `usePDF()`: renders the invoice to a PDF and hands each new state up to
 * `InvoicePdfInstanceProvider`, which shares it. Renders nothing itself.
 *
 * Kept apart from the provider so that it, and everything it imports (react-pdf, pdfkit,
 * yoga, fontkit and both templates: ~470 KB compressed, 1.4 MB parsed), loads in its own
 * chunk after the form is on screen. See `lazy-invoice-pdf-generator.tsx`.
 */
export function InvoicePdfGenerator({
  invoiceData,
  qrCodeDataUrl,
  onInstanceChange,
}: InvoicePdfGeneratorProps) {
  const [instance, updatePdfInstance] = usePDF();

  // Keep the identity of the document stable, otherwise every re-render would regenerate
  // an identical PDF (see the effect below, which is keyed on it).
  const pdfDocument = useMemo(() => {
    return renderTemplate(invoiceData, qrCodeDataUrl);
  }, [invoiceData, qrCodeDataUrl]);

  useEffect(() => {
    updatePdfInstance(pdfDocument);
  }, [pdfDocument, updatePdfInstance]);

  // `usePDF` hands back a new object only when the render's state changes, so this runs
  // once per state, not once per render.
  useEffect(() => {
    // oxlint-disable-next-line react-you-might-not-need-an-effect/no-pass-data-to-parent -- the parent can't call `usePDF` itself: that would put the PDF engine back in the page's first chunk, which is what this component exists to avoid
    onInstanceChange(instance);
  }, [instance, onInstanceChange]);

  return null;
}
