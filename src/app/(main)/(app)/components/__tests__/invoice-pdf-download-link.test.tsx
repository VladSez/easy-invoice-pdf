// @vitest-environment happy-dom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CTA_TOAST_TIMEOUT,
  showCTAToast,
} from "@/app/(main)/(app)/components/cta-toasts";
import { CTAToastProvider } from "@/app/(main)/(app)/contexts/cta-toast-context";
import { InvoicePdfInstanceProvider } from "@/app/(main)/(app)/contexts/invoice-pdf-instance-context";
import {
  DEFAULT_METADATA,
  getAppMetadata,
  updateAppMetadata,
} from "@/app/(main)/(app)/utils/get-app-metadata";
import { getInitialInvoiceData } from "@/app/constants";
import {
  BUYERS_LOCAL_STORAGE_KEY,
  CTA_TOAST_STORAGE_KEY,
  DEFAULT_STRIPE_TOP_LINE_COLOR,
  SELLERS_LOCAL_STORAGE_KEY,
  type InvoiceData,
} from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DeviceContextProvider } from "@/contexts/device-context";
import { trackEvent } from "@/lib/analytics/track-event";
import { haptic } from "@/lib/haptic";
import { isTelegramInAppBrowser } from "@/utils/is-telegram-in-app-browser";

import {
  InvoicePDFDownloadLink,
  LOADING_BUTTON_TEXT,
} from "../invoice-pdf-download-link";

import "@testing-library/jest-dom/vitest";

const { mockUpdatePdfInstance, mockPdfStateRef, resetMockPdfState } =
  vi.hoisted(() => {
    const mockUpdatePdfInstance = vi.fn();

    const mockPdfStateRef = {
      current: {
        loading: false,
        url: "blob:http://localhost/fake-pdf" as string | null,
        error: null as Error | null,
      },
    };

    const resetMockPdfState = () => {
      mockPdfStateRef.current = {
        loading: false,
        url: "blob:http://localhost/fake-pdf",
        error: null,
      };
    };

    return { mockUpdatePdfInstance, mockPdfStateRef, resetMockPdfState };
  });

vi.mock("@react-pdf/renderer/lib/react-pdf.browser", async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...(actual as object),
    usePDF: () => {
      return [mockPdfStateRef.current, mockUpdatePdfInstance];
    },
  };
});

// The generator is lazy-loaded in the app; render it synchronously here
vi.mock("@/app/(main)/(app)/contexts/lazy-invoice-pdf-generator", async () => {
  const { InvoicePdfGenerator } =
    await import("@/app/(main)/(app)/contexts/invoice-pdf-generator");

  return { LazyInvoicePdfGenerator: InvoicePdfGenerator };
});

vi.mock("@/lib/analytics/track-event", () => {
  return {
    trackEvent: vi.fn(),
  };
});

vi.mock("@sentry/nextjs", () => {
  return {
    captureException: vi.fn(),
  };
});

vi.mock("@/utils/is-telegram-in-app-browser", () => {
  return {
    isTelegramInAppBrowser: vi.fn(() => {
      return false;
    }),
  };
});

vi.mock("@/app/(main)/(app)/utils/get-app-metadata", async () => {
  const actual = await vi.importActual(
    "@/app/(main)/(app)/utils/get-app-metadata",
  );

  return {
    ...(actual as object),
    getAppMetadata: vi.fn(),
    updateAppMetadata: vi.fn(),
  };
});

vi.mock("@/app/(main)/(app)/components/cta-toasts", async () => {
  const actual = await vi.importActual(
    "@/app/(main)/(app)/components/cta-toasts",
  );

  return {
    ...(actual as object),
    showCTAToast: vi.fn(),
  };
});

vi.mock("@/lib/haptic", () => {
  return {
    haptic: vi.fn(),
  };
});

vi.mock("@/components/ui/toasts/error-generating-pdf-toast", () => {
  return {
    ErrorGeneratingPdfToast: vi.fn(),
  };
});

vi.mock("sonner", () => {
  return {
    toast: Object.assign(vi.fn(), {
      error: vi.fn(),
      info: vi.fn(),
      dismiss: vi.fn(),
    }),
  };
});

interface RenderOptions {
  invoiceData?: InvoiceData;
  qrCodeDataUrl?: string;
  isMobile?: boolean;
  inAppInfo?: { isInApp: boolean; name: string | null };
}

function renderInvoicePDFDownloadLink({
  invoiceData = getInitialInvoiceData(),
  qrCodeDataUrl = "data:image/png;base64,abc",
  isMobile = false,
  inAppInfo = { isInApp: false, name: null },
}: RenderOptions = {}) {
  return render(
    <TooltipProvider delayDuration={0}>
      <DeviceContextProvider
        isDesktop
        isAndroid={false}
        isMobile={isMobile}
        inAppInfo={inAppInfo}
      >
        <CTAToastProvider>
          {/* The download link reads the PDF from the shared instance, so it needs the provider */}
          <InvoicePdfInstanceProvider
            invoiceData={invoiceData}
            qrCodeDataUrl={qrCodeDataUrl}
          >
            <InvoicePDFDownloadLink
              invoiceData={invoiceData}
              isMobile={isMobile}
            />
          </InvoicePdfInstanceProvider>
        </CTAToastProvider>
      </DeviceContextProvider>
    </TooltipProvider>,
  );
}

function getDownloadLink() {
  return screen.getByRole("link", { name: /Download PDF/i });
}

describe("InvoicePDFDownloadLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetMockPdfState();
    // the CTA toast cooldown is persisted, so it has to be cleared between tests
    localStorage.clear();
    vi.mocked(isTelegramInAppBrowser).mockReturnValue(false);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("should render a language-specific desktop download link when PDF is ready", () => {
    renderInvoicePDFDownloadLink();

    expect(getDownloadLink()).toHaveTextContent("Download PDF in English");
  });

  it("should render a concise mobile download link", () => {
    renderInvoicePDFDownloadLink({ isMobile: true });

    expect(getDownloadLink()).toHaveTextContent("Download PDF");
    expect(getDownloadLink()).not.toHaveTextContent("Download PDF in English");
  });

  it("should call updatePdfInstance when document mounts", () => {
    renderInvoicePDFDownloadLink();

    expect(mockUpdatePdfInstance).toHaveBeenCalledTimes(1);
  });

  it("should show loading state while PDF is generating", () => {
    mockPdfStateRef.current = {
      loading: true,
      url: null,
      error: null,
    };

    renderInvoicePDFDownloadLink();

    const link = screen.getByRole("link", { name: LOADING_BUTTON_TEXT });

    expect(within(link).getByText(LOADING_BUTTON_TEXT)).toBeInTheDocument();
    expect(link).toHaveClass("pointer-events-none");
  });

  it("should show loading state before the first PDF exists", () => {
    // what `usePDF()` returns before the provider has queued the first render
    mockPdfStateRef.current = {
      loading: false,
      url: null,
      error: null,
    };

    renderInvoicePDFDownloadLink();

    const link = screen.getByRole("link", { name: LOADING_BUTTON_TEXT });

    expect(link).toHaveClass("pointer-events-none");
    expect(link).not.toHaveAttribute("download");
  });

  it("should set href and download attributes when PDF url is available", () => {
    const invoiceData = {
      ...getInitialInvoiceData(),
      invoiceNumberObject: {
        ...getInitialInvoiceData().invoiceNumberObject,
        value: "01/2025",
      },
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    const link = getDownloadLink();

    expect(link).toHaveAttribute("href", "blob:http://localhost/fake-pdf");
    expect(link).toHaveAttribute("download", "invoice-EN-01-2025.pdf");
  });

  it("should track download_invoice on successful click", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T12:00:00.000Z"));
    vi.mocked(getAppMetadata).mockReturnValue({
      ...DEFAULT_METADATA,
      invoiceCreatedAt: "2026-11-28T09:00:00.000Z",
      invoiceDownloadCount: 3,
      invoiceSharedCount: 1,
      invoiceLastDownloadedAt: "2026-12-06T18:00:00.000Z",
    });
    localStorage.setItem(
      SELLERS_LOCAL_STORAGE_KEY,
      JSON.stringify([{ id: "a" }, { id: "b" }]),
    );

    renderInvoicePDFDownloadLink();

    fireEvent.click(getDownloadLink());

    expect(haptic).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith({
      event: "download_invoice",
      data: {
        invoice_template: "default",
        invoice_language: "en",
        invoice_currency: "EUR",
        invoice_date_format: "YYYY-MM-DD (default)",
        invoice_number_format_locale: "en",
        invoice_item_count: 1,
        has_item_discount: false,
        has_logo: false,
        has_qr_code: false,
        has_receiver_signature: false,
        has_issuer_signature: false,
        // this download included
        total_invoices_generated: 4,
        total_invoices_shared: 1,
        days_since_first_use: 10,
        first_use_date: "28-11-2026-09:00 UTC",
        days_since_last_download: 1,
        saved_sellers_count: 2,
        saved_buyers_count: 0,
      },
    });
    expect(vi.mocked(trackEvent).mock.lastCall?.[0].data).not.toHaveProperty(
      "stripe_top_line_color",
    );
    expect(vi.mocked(trackEvent).mock.lastCall?.[0].data).not.toHaveProperty(
      "stripe_top_line_color_type",
    );
    expect(updateAppMetadata).toHaveBeenCalledTimes(1);

    const updater = vi.mocked(updateAppMetadata).mock.lastCall?.[0];

    expect(updater?.({ ...DEFAULT_METADATA, invoiceDownloadCount: 3 })).toEqual(
      expect.objectContaining({
        invoiceDownloadCount: 4,
        invoiceLastDownloadedAt: "2026-12-08T12:00:00.000Z",
      }),
    );
    expect(toast.dismiss).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(CTA_TOAST_TIMEOUT);

    expect(showCTAToast).toHaveBeenCalledTimes(1);
  });

  it("should leave out the days since last download on the first download", () => {
    vi.mocked(getAppMetadata).mockReturnValue(DEFAULT_METADATA);

    renderInvoicePDFDownloadLink();

    fireEvent.click(getDownloadLink());

    const data = vi.mocked(trackEvent).mock.lastCall?.[0].data;

    expect(data).toMatchObject({
      total_invoices_generated: 1,
      total_invoices_shared: 0,
      days_since_first_use: 0,
    });
    expect(data?.days_since_last_download).toBeUndefined();
  });

  it("should leave out the metadata properties when no metadata is stored", () => {
    vi.mocked(getAppMetadata).mockReturnValue(null);
    localStorage.setItem(BUYERS_LOCAL_STORAGE_KEY, "not json");

    renderInvoicePDFDownloadLink();

    fireEvent.click(getDownloadLink());

    const data = vi.mocked(trackEvent).mock.lastCall?.[0].data;

    expect(data?.total_invoices_generated).toBeUndefined();
    expect(data?.total_invoices_shared).toBeUndefined();
    expect(data?.days_since_first_use).toBeUndefined();
    expect(data?.first_use_date).toBeUndefined();
    expect(data?.days_since_last_download).toBeUndefined();
    expect(data?.saved_sellers_count).toBe(0);
    expect(data?.saved_buyers_count).toBeUndefined();
  });

  it("should report has_item_discount when an item has a discount", () => {
    const initialInvoiceData = getInitialInvoiceData();
    const invoiceData = {
      ...initialInvoiceData,
      items: [
        ...initialInvoiceData.items,
        { ...initialInvoiceData.items[0], discountAmount: 10 },
      ],
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      event: "download_invoice",
      data: {
        invoice_template: "default",
        has_item_discount: true,
      },
    });
  });

  it("should report the invoice language, currency and formats", () => {
    const invoiceData: InvoiceData = {
      ...getInitialInvoiceData(),
      template: "stripe",
      language: "pl",
      currency: "PLN",
      dateFormat: "DD.MM.YYYY",
      numberFormatLocale: "de",
      logo: "data:image/png;base64,abc",
      qrCodeData: "https://example.com/pay",
      qrCodeIsVisible: true,
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      event: "download_invoice",
      data: {
        invoice_template: "stripe",
        invoice_language: "pl",
        invoice_currency: "PLN",
        invoice_date_format: "DD.MM.YYYY (custom)",
        invoice_number_format_locale: "de",
        has_logo: true,
        has_qr_code: true,
      },
    });
  });

  it("should report the first use date in UTC", () => {
    vi.mocked(getAppMetadata).mockReturnValue({
      ...DEFAULT_METADATA,
      // already 29 November in Europe/Warsaw, still the 28th in UTC
      invoiceCreatedAt: "2026-11-28T23:30:00.000Z",
    });

    renderInvoicePDFDownloadLink();

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0].data).toMatchObject({
      first_use_date: "28-11-2026-23:30 UTC",
    });
  });

  it("should mark the template and language's own date format as default", () => {
    const invoiceData: InvoiceData = {
      ...getInitialInvoiceData(),
      template: "stripe",
      language: "pl",
      dateFormat: "D MMMM YYYY",
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0].data).toMatchObject({
      invoice_date_format: "D MMMM YYYY (default)",
    });
  });

  it("should report has_logo on the default template too", () => {
    const invoiceData: InvoiceData = {
      ...getInitialInvoiceData(),
      template: "default",
      logo: "data:image/png;base64,abc",
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      event: "download_invoice",
      data: { invoice_template: "default", has_logo: true },
    });
  });

  it("should report drawn signatures only for visible rows", () => {
    const invoiceData: InvoiceData = {
      ...getInitialInvoiceData(),
      template: "default",
      personAuthorizedToReceiveSignature: "data:image/png;base64,abc",
      personAuthorizedToReceiveFieldIsVisible: true,
      personAuthorizedToIssueSignature: "data:image/png;base64,def",
      personAuthorizedToIssueFieldIsVisible: false,
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      event: "download_invoice",
      data: { has_receiver_signature: true, has_issuer_signature: false },
    });
  });

  it("should not report signatures on the stripe template, which does not draw them", () => {
    const invoiceData: InvoiceData = {
      ...getInitialInvoiceData(),
      template: "stripe",
      personAuthorizedToReceiveSignature: "data:image/png;base64,abc",
      personAuthorizedToIssueSignature: "data:image/png;base64,def",
    };

    renderInvoicePDFDownloadLink({ invoiceData });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      event: "download_invoice",
      data: { has_receiver_signature: false, has_issuer_signature: false },
    });
  });

  it("should report the stripe top line color, falling back to the default amber", () => {
    renderInvoicePDFDownloadLink({
      invoiceData: { ...getInitialInvoiceData(), template: "stripe" },
    });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      data: {
        stripe_top_line_color: DEFAULT_STRIPE_TOP_LINE_COLOR,
        stripe_top_line_color_type: "default",
      },
    });
  });

  it("should report the amber picked by hand as the default color", () => {
    renderInvoicePDFDownloadLink({
      invoiceData: {
        ...getInitialInvoiceData(),
        template: "stripe",
        stripeTopLineColor: DEFAULT_STRIPE_TOP_LINE_COLOR,
      },
    });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      data: { stripe_top_line_color_type: "default" },
    });
  });

  it("should report a custom stripe top line color", () => {
    renderInvoicePDFDownloadLink({
      invoiceData: {
        ...getInitialInvoiceData(),
        template: "stripe",
        stripeTopLineColor: "#6366f1",
      },
    });

    fireEvent.click(getDownloadLink());

    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      data: {
        stripe_top_line_color: "#6366f1",
        stripe_top_line_color_type: "custom",
      },
    });
  });

  it("should not show the CTA toast again while the cooldown is active", async () => {
    vi.useFakeTimers();

    // pretend a CTA toast was shown a minute ago
    localStorage.setItem(CTA_TOAST_STORAGE_KEY, String(Date.now() - 60_000));

    renderInvoicePDFDownloadLink();

    fireEvent.click(getDownloadLink());

    // the download itself still goes through
    expect(vi.mocked(trackEvent).mock.lastCall?.[0]).toMatchObject({
      event: "download_invoice",
      data: {
        invoice_template: "default",
        has_item_discount: false,
      },
    });

    await vi.advanceTimersByTimeAsync(CTA_TOAST_TIMEOUT);

    expect(showCTAToast).not.toHaveBeenCalled();
  });

  it("should show the CTA toast again once the cooldown has expired", async () => {
    vi.useFakeTimers();

    // the cooldown is 24 hours, so a toast shown two days ago no longer suppresses it
    localStorage.setItem(
      CTA_TOAST_STORAGE_KEY,
      String(Date.now() - 2 * 24 * 60 * 60 * 1000),
    );

    renderInvoicePDFDownloadLink();

    fireEvent.click(getDownloadLink());

    await vi.advanceTimersByTimeAsync(CTA_TOAST_TIMEOUT);

    expect(showCTAToast).toHaveBeenCalledTimes(1);
  });

  it("should show error toast when the PDF failed to generate and there is no url", async () => {
    mockPdfStateRef.current = {
      loading: false,
      url: null,
      error: new Error("PDF generation failed"),
    };

    const user = userEvent.setup();

    renderInvoicePDFDownloadLink();

    await user.click(getDownloadLink());

    expect(toast.error).toHaveBeenCalledWith(
      "File not available. Please try again in different browser.",
      expect.objectContaining({
        id: "file-not-available-error-toast",
      }),
    );
    // the provider reports the failed render itself; the click must not count a download
    expect(trackEvent).not.toHaveBeenCalledWith(
      expect.objectContaining({ event: "download_invoice" }),
    );
  });

  it("should block download inside in-app browser", async () => {
    const user = userEvent.setup();

    renderInvoicePDFDownloadLink({
      inAppInfo: { isInApp: true, name: "Instagram" },
    });

    await user.click(getDownloadLink());

    expect(toast).toHaveBeenCalledWith(
      "Downloads are blocked inside Instagram. Open in your browser to save.",
      expect.objectContaining({
        id: "downloads-blocked-inside-app-toast",
      }),
    );
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("should block download inside Telegram preview browser", async () => {
    vi.mocked(isTelegramInAppBrowser).mockReturnValue(true);

    const user = userEvent.setup();

    renderInvoicePDFDownloadLink();

    await user.click(getDownloadLink());

    expect(toast).toHaveBeenCalledWith(
      "Downloads are blocked inside Telegram. Open in your browser to save.",
      expect.objectContaining({
        id: "downloads-blocked-inside-telegram-toast",
      }),
    );
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("should not track a download when the PDF failed to generate", async () => {
    const user = userEvent.setup();

    mockPdfStateRef.current = {
      loading: false,
      url: "blob:http://localhost/fake-pdf",
      error: new Error("PDF generation failed"),
    };

    renderInvoicePDFDownloadLink();

    await user.click(getDownloadLink());

    // the provider reports the failure itself, the button just must not count it
    // as a download
    expect(trackEvent).not.toHaveBeenCalledWith(
      expect.objectContaining({ event: "download_invoice" }),
    );
    expect(haptic).not.toHaveBeenCalled();
  });

  it("should show responsibility tooltip on hover", async () => {
    const user = userEvent.setup();

    renderInvoicePDFDownloadLink();

    await user.hover(getDownloadLink());

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Your Responsibility",
    );
  });
});
