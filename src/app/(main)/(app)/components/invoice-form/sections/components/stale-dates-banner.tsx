import dayjs from "dayjs";
import { ChevronDown, Clock } from "lucide-react";
import { useId, useState } from "react";
import type { UseFormSetValue } from "react-hook-form";
import { toast } from "sonner";

import { formatDateWithLocale } from "@/app/(main)/(app)/utils/format-date-with-locale";
import {
  getCurrentMonthAndYear,
  isServicePeriodStartInCurrentMonth,
} from "@/app/(main)/(app)/utils/format-service-period";
import {
  getPaymentDueForTerm,
  getPaymentTermDays,
} from "@/app/(main)/(app)/utils/payment-terms";
import type { InvoiceData, SupportedLanguages } from "@/app/schema";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

interface StaleDatesBannerProps {
  dateOfIssue: string;
  dateOfService: string;
  dateOfServiceStart: string;
  invoiceNumberValue: string;
  paymentDue: string;
  selectedDateFormat: string;
  /** Invoice PDF language — the dates in the banner are formatted in it. */
  language: SupportedLanguages;
  setValue: UseFormSetValue<InvoiceData>;
  isMobile: boolean;
}

interface StaleItem {
  /** Stable id of the field, sent with the analytics events (`invoiceNumber`, `paymentDue`). */
  field: string;
  /** The field's name, as its label in the form reads. */
  label: string;
  /** What is off, as a sentence, used as the banner's title when it is the only stale field. */
  summary: string;
  oldValue: string;
  newValue: string;
  /** Why the suggested value is what it is ("today", "end of current month"). */
  hint: string;
  /** The text of the single-field fix button ("Use today", "Use 1/09-2026"). */
  fixLabel: string;
  /** Sets the field (and anything that moves with it) to the suggested value. */
  apply: () => void;
}

/**
 * A quiet notice under the dates that detects stale invoice dates and fixes them in one click.
 *
 * It checks whether the date of issue, the service period, the payment due date and the
 * invoice number are behind the current date. One stale field is named in the title, with its
 * change on the line below and a button that fixes just that field. Several are counted, with
 * an "Update all" button, and the old → new list stays folded behind "Show changes", since each
 * field already shows its own warning and fix right under it.
 *
 * Dates are rendered in the invoice PDF's language, so the preview of the change
 * matches what the generated PDF will say.
 */
export function StaleDatesBanner({
  dateOfIssue,
  dateOfService,
  dateOfServiceStart,
  invoiceNumberValue,
  paymentDue,
  selectedDateFormat,
  language,
  setValue,
  isMobile,
}: StaleDatesBannerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const titleId = useId();
  const changesId = useId();

  const formatDate = (date: dayjs.ConfigType) => {
    return formatDateWithLocale({ date, selectedDateFormat, language });
  };

  const isDateOfIssueStale = !dayjs(dateOfIssue).isSame(dayjs(), "day");
  const isDateOfServiceStale = !dayjs(dateOfService).isSame(
    dayjs().endOf("month"),
    "day",
  );
  const isDateOfServiceStartStale =
    !!dateOfServiceStart &&
    !isServicePeriodStartInCurrentMonth(dateOfServiceStart);
  const currentMonthAndYear = getCurrentMonthAndYear();
  const extractedMonthYear = /(\d{2}-\d{4})/.exec(invoiceNumberValue)?.[1];
  const isInvoiceNumberStale = extractedMonthYear !== currentMonthAndYear;

  /**
   * Any due date on or after the date of issue is a payment term of its own ("Due 7 days
   * after issue"), so the payment due date is only listed when it is not set or falls
   * before the date of issue. Moving the date of issue still moves it along, keeping its term.
   */
  const isPaymentDueStale =
    !paymentDue || dayjs(paymentDue).isBefore(dayjs(dateOfIssue), "day");
  const paymentTermDays = getPaymentTermDays({ dateOfIssue, paymentDue });

  /**
   * The suggested values as of this render, for display only. Every fix works its values
   * out again when clicked, so an editor left open past midnight (or into a new month)
   * never writes yesterday's date.
   */
  const {
    today,
    startOfMonth,
    endOfMonth,
    newPaymentDue,
    targetInvoiceNumber,
  } = getTargets({ paymentTermDays });

  const fallbackValue = "(not set)";

  /**
   * The stale fields, in the order they are listed in the banner. That order mirrors the
   * form itself — invoice number, date of issue, service period start, service period end,
   * payment due — so scanning the banner and scanning the fields walk the invoice the same
   * way, and the service period reads as a range rather than backwards.
   */
  const ITEMS: (false | StaleItem)[] = [
    isInvoiceNumberStale && {
      field: "invoiceNumber",
      label: "Invoice number",
      summary: "Invoice number isn’t for this month",
      oldValue: invoiceNumberValue ? invoiceNumberValue : fallbackValue,
      newValue: targetInvoiceNumber,
      hint: "current month",
      fixLabel: `Use ${targetInvoiceNumber}`,
      apply: () => {
        setValue(
          "invoiceNumberObject.value",
          getTargets({ paymentTermDays }).targetInvoiceNumber,
        );
      },
    },
    isDateOfIssueStale && {
      field: "dateOfIssue",
      label: "Date of issue",
      summary: "Date of issue isn’t today",
      oldValue: dateOfIssue ? formatDate(dateOfIssue) : fallbackValue,
      newValue: formatDate(today),
      hint: "today",
      fixLabel: "Use today",
      apply: () => {
        const targets = getTargets({ paymentTermDays });

        setValue("dateOfIssue", targets.today);
        // the payment due date keeps its term, so it moves with the date of issue
        setValue("paymentDue", targets.newPaymentDue);
      },
    },
    isDateOfServiceStartStale && {
      field: "dateOfServiceStart",
      label: "Service period start",
      summary: "Service period doesn’t start this month",
      oldValue: dateOfServiceStart
        ? formatDate(dateOfServiceStart)
        : fallbackValue,
      newValue: formatDate(startOfMonth),
      hint: "start of current month",
      fixLabel: `Use ${formatDate(startOfMonth)}`,
      apply: () => {
        setValue(
          "dateOfServiceStart",
          getTargets({ paymentTermDays }).startOfMonth,
        );
      },
    },
    isDateOfServiceStale && {
      field: "dateOfService",
      label: "Service period end",
      summary: "Service period doesn’t end this month",
      oldValue: dateOfService ? formatDate(dateOfService) : fallbackValue,
      newValue: formatDate(endOfMonth),
      hint: "end of current month",
      fixLabel: `Use ${formatDate(endOfMonth)}`,
      apply: () => {
        setValue("dateOfService", getTargets({ paymentTermDays }).endOfMonth);
      },
    },
    isPaymentDueStale && {
      field: "paymentDue",
      label: "Payment due",
      summary: paymentDue
        ? "Payment due is before the date of issue"
        : "Payment due isn’t set",
      oldValue: paymentDue ? formatDate(paymentDue) : fallbackValue,
      newValue: formatDate(newPaymentDue),
      hint: `date of issue + ${paymentTermDays} ${paymentTermDays === 1 ? "day" : "days"}`,
      fixLabel: `Use ${formatDate(newPaymentDue)}`,
      apply: () => {
        // Counted from the date of issue the invoice ends up with: today when that date
        // is moving too ("Update all"), else the one it already has, so a click after
        // midnight still lands on the date the button offered and keeps the term.
        setValue(
          "paymentDue",
          isDateOfIssueStale
            ? getTargets({ paymentTermDays }).newPaymentDue
            : getPaymentDueForTerm({ dateOfIssue, paymentTermDays }),
        );
      },
    },
  ];

  const staleItems = ITEMS.filter((item): item is StaleItem => {
    return item !== false;
  });

  const [onlyItem] = staleItems;
  const isSingle = staleItems.length === 1;

  const toastPosition = isMobile ? "top-center" : "bottom-right";

  /** What every banner event carries: which fields were stale, and where. */
  const analyticsData = {
    stale_fields: staleItems
      .map((item) => {
        return item.field;
      })
      .join(","),
    invoice_language: language,
    device: isMobile ? "mobile" : "desktop",
  };

  /**
   * The multi-field events also say how many fields were stale. The single-fix event leaves
   * the count out, as it is always 1 there.
   */
  const multiFieldAnalyticsData = {
    ...analyticsData,
    stale_fields_count: staleItems.length,
  };

  return (
    <div
      className="rounded-xl border border-amber-200 bg-amber-50 py-2 pl-3 pr-2 duration-200 animate-in fade-in slide-in-from-bottom-1"
      role="region"
      aria-live="polite"
      aria-labelledby={titleId}
      data-testid="out-of-date-dates-helper"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-[1_1_160px] gap-2">
          <Clock
            className="mt-px size-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p
              id={titleId}
              className="text-pretty text-[13px] font-semibold leading-[18px] text-amber-900"
            >
              {isSingle
                ? onlyItem.summary
                : `${staleItems.length} fields are out of date`}
            </p>

            {isSingle ? (
              <p className="mt-px text-xs tabular-nums leading-4 text-amber-800">
                <ChangeValues item={onlyItem} />
              </p>
            ) : (
              <button
                type="button"
                className="relative mt-0.5 inline-flex items-center gap-0.5 text-xs leading-4 text-amber-800 after:absolute after:-inset-x-1 after:-inset-y-2 hover:text-amber-950"
                aria-expanded={isExpanded}
                aria-controls={changesId}
                // see the note on the update button below
                onMouseDown={(event) => {
                  event.preventDefault();
                }}
                onClick={() => {
                  if (!isExpanded) {
                    trackEvent({
                      event: "stale_dates_show_changes_clicked",
                      data: multiFieldAnalyticsData,
                    });
                  }

                  setIsExpanded(!isExpanded);
                }}
              >
                {isExpanded ? "Hide changes" : "Show changes"}
                <ChevronDown
                  className={cn(
                    "size-3 transition-transform duration-200 ease-out",
                    isExpanded ? "rotate-180" : "",
                  )}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          className="shrink-0 transition-transform duration-150 ease-out active:scale-[0.97]"
          // The banner sits under the date fields, so this is nearly always tapped straight
          // from a focused input -- the case where Safari moves focus to the nearest
          // focusable ancestor, scrolls it into view and retargets the click away from the
          // button. Keeping focus put makes the tap land. See the same note in
          // `sections/invoice-items.tsx`.
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          onClick={() => {
            trackEvent(
              isSingle
                ? {
                    event: "stale_dates_single_fix_clicked",
                    data: analyticsData,
                  }
                : {
                    event: "stale_dates_update_all_clicked",
                    data: multiFieldAnalyticsData,
                  },
            );

            for (const item of staleItems) {
              item.apply();
            }

            toast.success(
              isSingle
                ? `${onlyItem.label} updated`
                : "All dates updated successfully",
              { position: toastPosition },
            );
          }}
        >
          {isSingle ? onlyItem.fixLabel : "Update all"}
        </Button>
      </div>

      {!isSingle && isExpanded ? (
        <dl
          id={changesId}
          className="mb-0.5 mt-2 rounded-lg bg-white px-2.5 py-1 shadow-[0_0_0_1px_rgb(217_119_6/0.18)] duration-150 animate-in fade-in slide-in-from-top-1"
        >
          {staleItems.map((item) => {
            return (
              <div
                key={item.label}
                // label above its change, so every row reads the same way however long
                // the dates and the hint are
                className="border-t border-amber-100 py-1.5 text-xs leading-4 first:border-t-0"
              >
                <dt className="text-slate-600">{item.label}</dt>
                <dd className="mt-0.5 text-pretty tabular-nums text-slate-900">
                  <ChangeValues item={item} />
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
    </div>
  );
}

/** "old → new (hint)": the current value struck through, the suggested one in bold, then why. */
function ChangeValues({ item }: { item: StaleItem }) {
  return (
    <>
      <span className="whitespace-nowrap text-slate-500 line-through decoration-slate-400">
        {item.oldValue}
      </span>
      <span aria-hidden="true"> → </span>
      <span className="sr-only"> changes to </span>
      <span className="whitespace-nowrap font-semibold text-slate-900">
        {item.newValue}
      </span>{" "}
      <span className="whitespace-nowrap text-emerald-700">({item.hint})</span>
    </>
  );
}

interface GetTargetsArgs {
  /** Days between the date of issue and the payment due date, kept when both move. */
  paymentTermDays: number;
}

/** The values the banner suggests, worked out from the current time on every call. */
function getTargets({ paymentTermDays }: GetTargetsArgs) {
  const now = dayjs();
  const today = now.format("YYYY-MM-DD");

  return {
    today,
    startOfMonth: now.startOf("month").format("YYYY-MM-DD"),
    endOfMonth: now.endOf("month").format("YYYY-MM-DD"),
    newPaymentDue: getPaymentDueForTerm({
      dateOfIssue: today,
      paymentTermDays,
    }),
    targetInvoiceNumber: `1/${getCurrentMonthAndYear()}`,
  };
}
