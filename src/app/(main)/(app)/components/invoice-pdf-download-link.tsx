import dayjs, { type Dayjs } from "dayjs";
import utc from "dayjs/plugin/utc";
import { DownloadIcon, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { useInvoicePdfInstance } from "@/app/(main)/(app)/contexts/invoice-pdf-instance-context";
import {
  BUYERS_LOCAL_STORAGE_KEY,
  DEFAULT_STRIPE_TOP_LINE_COLOR,
  getDefaultDateFormat,
  LANGUAGE_TO_LABEL,
  resolveNumberFormatLocale,
  SELLERS_LOCAL_STORAGE_KEY,
  type InvoiceData,
  type LocalStorageKey,
  type Metadata,
  type SupportedLanguages,
} from "@/app/schema";
import { CustomTooltip } from "@/components/ui/tooltip";
import { useDeviceContext } from "@/contexts/device-context";
import { trackEvent } from "@/lib/analytics/track-event";
import { haptic } from "@/lib/haptic";
import { cn } from "@/lib/utils";
import { isTelegramInAppBrowser } from "@/utils/is-telegram-in-app-browser";

import { useCTAToast } from "../contexts/cta-toast-context";
import { getAppStorageItem } from "../utils/app-local-storage";
import { getAppMetadata, updateAppMetadata } from "../utils/get-app-metadata";
import { CTA_TOAST_TIMEOUT, showCTAToast } from "./cta-toasts";
import { cheerForInvoice } from "./snow/snowman-cheer";

dayjs.extend(utc);

const LOADING_BUTTON_TIMEOUT = 400;
export const LOADING_BUTTON_TEXT = "Generating Document...";

// Separate button states into a memoized component
const ButtonContent = ({
  isLoading,
  isMobile,
  language,
}: {
  isLoading: boolean;
  isMobile: boolean;
  language: SupportedLanguages;
}) => {
  if (isLoading) {
    return (
      <span className="inline-flex items-center">
        <Loader2 className="mr-1.5 size-4 animate-spin" />
        <span className="animate-pulse">{LOADING_BUTTON_TEXT}</span>
      </span>
    );
  }

  const languageLabel = LANGUAGE_TO_LABEL[language];

  return (
    <span className="inline-flex items-center">
      <DownloadIcon className="mr-1.5 size-4" />
      {isMobile ? "Download PDF" : `Download PDF in ${languageLabel}`}
    </span>
  );
};

export function InvoicePDFDownloadLink({
  invoiceData,
  isMobile,
}: {
  invoiceData: InvoiceData;
  isMobile: boolean;
}) {
  const { inAppInfo } = useDeviceContext();
  const { hasTriggeredCTAAction, markCTAActionTriggered } = useCTAToast();

  // The very same PDF the preview shows, generated once by `InvoicePdfInstanceProvider`
  const { loading: pdfLoading, url, error } = useInvoicePdfInstance();
  const [isLoading, setIsLoading] = useState(false);

  const isTelegramPreviewBrowser = isTelegramInAppBrowser();

  const handleDownloadPDFClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!url) {
        e.preventDefault();

        toast.error(
          "File not available. Please try again in different browser.",
          {
            id: "file-not-available-error-toast",
            position: isMobile ? "top-center" : "bottom-right",
          },
        );
        return;
      }

      if (inAppInfo?.isInApp) {
        e.preventDefault();

        toast(
          `Downloads are blocked inside ${inAppInfo?.name ?? "this app"}. Open in your browser to save.`,
          {
            icon: "📱",
            id: "downloads-blocked-inside-app-toast",
            position: isMobile ? "top-center" : "bottom-right",
          },
        );

        return;
      }

      if (isTelegramPreviewBrowser) {
        e.preventDefault();
        toast(
          `Downloads are blocked inside Telegram. Open in your browser to save.`,
          {
            icon: "📱",
            id: "downloads-blocked-inside-telegram-toast",
            position: isMobile ? "top-center" : "bottom-right",
          },
        );

        return;
      }

      if (!isLoading && !error) {
        haptic();

        const downloadedAt = dayjs();

        // read before the update below, which overwrites the last download time
        const metadataBeforeDownload = getAppMetadata();

        updateAppMetadata((current) => {
          return {
            ...current,
            invoiceDownloadCount: (current?.invoiceDownloadCount ?? 0) + 1,
            invoiceLastDownloadedAt: downloadedAt.toISOString(),
          };
        });

        // track download event
        trackEvent({
          event: "download_invoice",
          data: {
            ...getDownloadInvoiceEventData(invoiceData),
            ...getUsageEventData({
              metadataBeforeDownload,
              downloadedAt,
            }),
          },
        });

        cheerForInvoice();

        // close all other toasts (if any)
        toast.dismiss();

        // downloading the PDF is the only thing that shows the CTA toast, and it
        // is shown at most once every 24 hours (cooldown lives in `useCTAToast`)
        if (!hasTriggeredCTAAction) {
          markCTAActionTriggered();

          setTimeout(() => {
            showCTAToast();
          }, CTA_TOAST_TIMEOUT);
        }
      }
    },
    [
      url,
      inAppInfo?.isInApp,
      inAppInfo?.name,
      isTelegramPreviewBrowser,
      isLoading,
      error,
      isMobile,
      invoiceData,
      hasTriggeredCTAAction,
      markCTAActionTriggered,
    ],
  );

  const invoiceNumberValue = invoiceData?.invoiceNumberObject?.value;

  // Replace all slashes with dashes (e.g. 01/2025 -> 01-2025)
  const formattedInvoiceNumber = invoiceNumberValue
    ? invoiceNumberValue?.replace(/\//g, "-")
    : dayjs().format("MM-YYYY"); // Fallback to current month and year if no invoice number

  const filename = `invoice-${invoiceData?.language?.toUpperCase()}-${formattedInvoiceNumber}.pdf`;

  // Handle loading state (for better UX)
  useEffect(() => {
    if (!pdfLoading) {
      const timer = setTimeout(() => {
        return setIsLoading(false);
      }, LOADING_BUTTON_TIMEOUT);

      return () => {
        return clearTimeout(timer);
      };
    }
    // oxlint-disable-next-line react/set-state-in-effect -- `pdfLoading` comes from the shared PDF instance, and the button holds its loading state for `LOADING_BUTTON_TIMEOUT` after it clears; there is no event here to derive this from
    setIsLoading(true);

    // it's ok to return here
    // oxlint-disable-next-line no-useless-return
    return;
  }, [pdfLoading]);

  // `usePDF()` starts out as `{ url: null, loading: false }`, before the provider has queued
  // the first render. Without counting that as loading the button read "Download PDF" with
  // no file behind it (`href="#"`), and a click in that window only got the "File not
  // available" toast. A failed render (`error`) is not loading: there the toast is right.
  const isPreparingPdf = isLoading || (!url && !error);

  // The button is a fixed width so the layout does not shift while the PDF regenerates,
  // which means "Download PDF in <language>" has to be measured against the longest name.
  const isLongLanguageString =
    invoiceData.language === "pt" || invoiceData.language === "nb";
  const isExtraLongLanguageString = invoiceData.language === "pt-BR";

  return (
    <CustomTooltip
      content={
        <div className="flex items-center gap-3 p-2">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              Your Responsibility
            </p>
            <p className="text-pretty text-xs leading-relaxed text-slate-700">
              Ensure this invoice complies with your local tax and accounting
              regulations before sending to clients.
            </p>
          </div>
        </div>
      }
      delayDuration={0}
      trigger={
        <a
          translate="no"
          href={url || "#"}
          download={url ? filename : undefined}
          onClick={handleDownloadPDFClick}
          className={cn(
            "h-[36px] w-full rounded-lg bg-slate-900 px-4 py-2 text-center text-sm font-medium text-white",
            "shadow-sm shadow-black/5 outline-offset-2 hover:bg-slate-900/90 active:scale-[98%] active:transition-transform",
            "focus-visible:border-indigo-500 focus-visible:ring focus-visible:ring-indigo-200 focus-visible:ring-opacity-50",
            "dark:bg-slate-50 dark:text-slate-900 dark:hover:bg-slate-50/90 lg:mb-0 lg:w-[230px]",
            {
              "pointer-events-none opacity-70": isPreparingPdf,
              "lg:w-[250px]": isLongLanguageString,
              "lg:w-[275px]": isExtraLongLanguageString,
            },
          )}
        >
          <ButtonContent
            isLoading={isPreparingPdf}
            isMobile={isMobile}
            language={invoiceData.language}
          />
        </a>
      }
    />
  );
}

/**
 * Properties of the `download_invoice` event: how the invoice is set up, never what it says.
 * Keys are snake_case to match the rest of the event properties in Umami and PostHog.
 */
function getDownloadInvoiceEventData(invoiceData: InvoiceData) {
  const isDefaultTemplate = invoiceData.template === "default";

  const isStripeTemplate = invoiceData.template === "stripe";

  const stripeTopLineColor =
    invoiceData.stripeTopLineColor ?? DEFAULT_STRIPE_TOP_LINE_COLOR;

  return {
    invoice_template: invoiceData.template,
    invoice_language: invoiceData.language,
    invoice_currency: invoiceData.currency,
    // e.g. "MMMM D, YYYY (default)": whether the format is the one the template and language start with
    invoice_date_format: `${invoiceData.dateFormat} (${
      invoiceData.dateFormat ===
      getDefaultDateFormat({
        language: invoiceData.language,
        template: invoiceData.template,
      })
        ? "default"
        : "custom"
    })`,
    invoice_number_format_locale: resolveNumberFormatLocale({
      language: invoiceData.language,
      numberFormatLocale: invoiceData.numberFormatLocale,
    }),
    invoice_item_count: invoiceData.items.length,
    has_item_discount: invoiceData.items.some((item) => {
      return item.discountAmount > 0;
    }),
    has_logo: Boolean(invoiceData.logo),
    has_qr_code: invoiceData.qrCodeIsVisible && Boolean(invoiceData.qrCodeData),
    // only the default template draws signatures, and only in a visible row
    has_receiver_signature:
      isDefaultTemplate &&
      invoiceData.personAuthorizedToReceiveFieldIsVisible &&
      Boolean(invoiceData.personAuthorizedToReceiveSignature),
    has_issuer_signature:
      isDefaultTemplate &&
      invoiceData.personAuthorizedToIssueFieldIsVisible &&
      Boolean(invoiceData.personAuthorizedToIssueSignature),
    // left out on the default template, which has no top line
    ...(isStripeTemplate
      ? {
          stripe_top_line_color: stripeTopLineColor,
          // picking the amber preset by hand still counts as the default
          stripe_top_line_color_type:
            stripeTopLineColor === DEFAULT_STRIPE_TOP_LINE_COLOR
              ? "default"
              : "custom",
        }
      : {}),
  };
}

/**
 * Properties of the `download_invoice` event that describe how this browser uses the app:
 * counts and day gaps from the stored metadata and the saved sellers and buyers, never
 * anything they contain. A property is left out when there is nothing stored to read it from.
 */
function getUsageEventData({
  metadataBeforeDownload,
  downloadedAt,
}: UsageEventDataOptions) {
  const lastDownloadedAt = metadataBeforeDownload?.invoiceLastDownloadedAt;

  return {
    // `updateAppMetadata` skips the write when nothing is stored, so there is no count then
    total_invoices_generated: metadataBeforeDownload
      ? metadataBeforeDownload.invoiceDownloadCount + 1
      : undefined,
    total_invoices_shared: metadataBeforeDownload?.invoiceSharedCount,
    days_since_first_use: metadataBeforeDownload
      ? downloadedAt.diff(metadataBeforeDownload.invoiceCreatedAt, "day")
      : undefined,
    // when this browser first used the app, in UTC, e.g. "28-11-2026-09:00 UTC"
    first_use_date: metadataBeforeDownload
      ? `${dayjs.utc(metadataBeforeDownload.invoiceCreatedAt).format("DD-MM-YYYY-HH:mm")} UTC`
      : undefined,
    // absent on the first download, and for anyone whose last download predates this field
    days_since_last_download: lastDownloadedAt
      ? downloadedAt.diff(lastDownloadedAt, "day")
      : undefined,
    saved_sellers_count: countSavedParties(SELLERS_LOCAL_STORAGE_KEY),
    saved_buyers_count: countSavedParties(BUYERS_LOCAL_STORAGE_KEY),
  };
}

/**
 * How many entries a saved sellers or buyers list holds, without validating them: the
 * event only needs the length, and the form drops invalid entries on its own load.
 *
 * @returns `undefined` when the stored value is not a JSON array.
 */
function countSavedParties(key: LocalStorageKey) {
  try {
    const stored: unknown = JSON.parse(getAppStorageItem(key) ?? "[]");

    return Array.isArray(stored) ? stored.length : undefined;
  } catch {
    return undefined;
  }
}

interface UsageEventDataOptions {
  /** The stored app metadata as it was before this download updated it. */
  metadataBeforeDownload: Metadata | null;
  /** When this download happened; the day gaps are counted up to it. */
  downloadedAt: Dayjs;
}
