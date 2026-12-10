import { ChevronRight, CircleAlert } from "lucide-react";
import { type Control, useWatch } from "react-hook-form";

import {
  getCollapsedItemDiscount,
  getCollapsedItemLine,
  getItemErrorMessages,
} from "@/app/(main)/(app)/utils/collapsed-item-summary";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import type {
  InvoiceData,
  SupportedCurrencies,
  SupportedNumberFormatLocale,
} from "@/app/schema";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * An item folded to one card: its name, gross amount and how that amount came about, or,
 * when the item has errors, the list of them. The whole card is the button that opens it.
 */
export function CollapsedInvoiceItem({
  control,
  index,
  toggleId,
  itemErrors,
  currency,
  numberFormatLocale,
  template,
  taxLabelText,
  onExpand,
}: CollapsedInvoiceItemProps) {
  const [
    name,
    amount,
    unit,
    netPrice,
    vat,
    preTaxAmount,
    discountType,
    discountValue,
    discountLabel,
    discountAmount,
  ] = useWatch({
    control,
    name: [
      `items.${index}.name`,
      `items.${index}.amount`,
      `items.${index}.unit`,
      `items.${index}.netPrice`,
      `items.${index}.vat`,
      `items.${index}.preTaxAmount`,
      `items.${index}.discountType`,
      `items.${index}.discountValue`,
      `items.${index}.discountLabel`,
      `items.${index}.discountAmount`,
    ],
  });

  const errorMessages = getItemErrorMessages(itemErrors);
  const hasErrors = errorMessages.length > 0;
  const trimmedName = name?.trim();
  const discount = getCollapsedItemDiscount({
    discountType,
    discountValue,
    discountLabel,
    discountAmount,
    amount,
    netPrice,
    currency,
    numberFormatLocale,
    template,
  });

  return (
    <div data-item-card={index} className="mb-4">
      {/* the whole card opens the item, so the whole card names that on hover */}
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <button
            type="button"
            id={toggleId}
            aria-expanded={false}
            onClick={onExpand}
            // hover only: focus lands here as soon as the item is collapsed, and the
            // tooltip would pop up under the pointer that just clicked Collapse. A
            // prevented focus event skips Radix's open-on-focus handler
            onFocus={(event) => {
              event.preventDefault();
            }}
            className={cn(
              "flex w-full items-start gap-2 rounded-xl border bg-white px-3 py-3 text-left shadow-sm transition-colors duration-150 ease-out hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300",
              hasErrors && "border-red-300",
            )}
          >
            <span className="-my-0.5 -ms-1 flex size-6 shrink-0 items-center justify-center text-slate-500">
              <ChevronRight className="size-4" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex items-start justify-between gap-3 text-sm">
                <span
                  className={cn(
                    "min-w-0 font-semibold [overflow-wrap:anywhere]",
                    trimmedName
                      ? "text-slate-950"
                      : "font-normal text-slate-500",
                  )}
                >
                  {/* the open card's buttons name "Invoice Item N"; this keeps the number
                  for screen readers without showing it */}
                  <span className="sr-only">Item {index + 1}: </span>
                  {trimmedName || "No name yet"}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-950">
                  {/* the amounts hold their last valid values while a field is invalid,
                  so they would show a total the item doesn't have */}
                  {hasErrors ? (
                    <>
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">, amount unavailable</span>
                    </>
                  ) : (
                    formatMoneyForTemplate({
                      amount: preTaxAmount,
                      currency,
                      numberFormatLocale,
                      template,
                    })
                  )}
                </span>
              </span>

              {hasErrors ? (
                <span className="flex items-start gap-1.5 text-xs text-red-700">
                  <CircleAlert
                    className="mt-px size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="flex flex-col gap-0.5">
                    {errorMessages.map((message) => {
                      return <span key={message}>{message}</span>;
                    })}
                  </span>
                </span>
              ) : (
                <>
                  <span className="text-xs tabular-nums text-slate-500">
                    {getCollapsedItemLine({
                      amount,
                      unit,
                      netPrice,
                      vat,
                      taxLabelText,
                      currency,
                      numberFormatLocale,
                      template,
                    })}
                  </span>
                  {/* the line above shows the price before the discount, so without this
                  the amount beside the name wouldn't add up. Set like the open item's green
                  discount row, its amount on the right under the item's total */}
                  {discount ? (
                    <span
                      data-testid={`collapsedItemDiscount${index}`}
                      className="flex items-start justify-between gap-3 text-xs font-semibold tabular-nums"
                    >
                      {/* a long label gives way first, so the rate and amount always show */}
                      <span className="flex min-w-0 gap-1 text-emerald-800">
                        <span
                          title={discount.label}
                          className="min-w-0 truncate"
                        >
                          {discount.label}
                        </span>
                        {discount.rate ? (
                          <span className="shrink-0">{discount.rate}</span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-emerald-700">
                        {discount.amount}
                      </span>
                    </span>
                  ) : null}
                </>
              )}
            </span>
          </button>
        </TooltipTrigger>
        {/* dark and close to the card, without an arrow: the card it names is right below */}
        <TooltipContent
          side="top"
          sideOffset={2}
          className="border-slate-900 bg-slate-900 px-2 py-1 text-xs text-white"
        >
          Expand item
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

interface CollapsedInvoiceItemProps {
  control: Control<InvoiceData>;
  index: number;
  /** Shared with the open card's toggle, so focus can move between the two. */
  toggleId: string;
  /** This item's validation errors, as the form passes them down. */
  itemErrors: unknown;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
  taxLabelText: string;
  onExpand: () => void;
}
