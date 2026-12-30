import { ChevronDown, CircleAlert, Copy, Pencil, Trash2 } from "lucide-react";
import { type Control, useWatch } from "react-hook-form";

import { CollapseTooltip } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapse-tooltip";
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
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * An item as a card: its name, gross amount and how that amount came about, or, when the
 * item has errors, the list of them. Edit, Duplicate and Delete sit in the strip under it;
 * clicking the summary edits the item too.
 */
export function InvoiceItemCard({
  control,
  index,
  itemErrors,
  currency,
  numberFormatLocale,
  template,
  taxLabelText,
  canDuplicate,
  opensInPlace,
  onEdit,
  onDuplicate,
  onDelete,
}: InvoiceItemCardProps) {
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

  const itemNumber = index + 1;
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
    <div
      role="group"
      aria-label={`Item ${itemNumber}`}
      className={cn(
        "overflow-hidden rounded-xl border border-slate-200 bg-white text-sm",
        hasErrors && "border-red-300",
      )}
    >
      {/* a larger target for the pointer than Edit or Expand, which does the same for the
          keyboard, so this one stays out of the tab order */}
      <button
        type="button"
        tabIndex={-1}
        onClick={onEdit}
        className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors duration-150 ease-out focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50"
        data-testid={`invoiceItemSummary${index}`}
      >
        <span className="flex w-full items-start justify-between gap-3">
          <span
            className={cn(
              // a name can run to 500 characters; the dialog shows all of it
              "line-clamp-3 min-w-0 font-semibold [overflow-wrap:anywhere]",
              trimmedName ? "text-slate-950" : "font-normal text-slate-500",
            )}
          >
            {trimmedName || "No name yet"}
          </span>
          <span className="max-w-[60%] shrink-0 text-right font-semibold tabular-nums text-slate-950 [overflow-wrap:anywhere]">
            {/* the amounts hold their last valid values while a field is invalid, so
                they would show a total the item doesn't have */}
            {hasErrors ? (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">Amount unavailable</span>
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
          <span className="flex flex-col gap-0.5 text-xs text-red-700">
            {errorMessages.map((message) => {
              return (
                <span key={message} className="flex items-start gap-1.5">
                  <CircleAlert
                    className="mt-px size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {message}
                </span>
              );
            })}
          </span>
        ) : (
          <>
            <span className="text-xs tabular-nums text-slate-500 [overflow-wrap:anywhere]">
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
            {/* the line above shows the price before the discount, so without this the
                amount beside the name wouldn't add up */}
            {discount ? (
              <span
                data-testid={`itemCardDiscount${index}`}
                className="flex w-full items-start justify-between gap-3 text-xs tabular-nums text-emerald-700"
              >
                {/* a long label gives way first, so the rate and amount always show */}
                <span className="flex min-w-0 gap-1">
                  <span title={discount.label} className="min-w-0 truncate">
                    {discount.label}
                  </span>
                  {discount.rate ? (
                    <span className="shrink-0">{discount.rate}</span>
                  ) : null}
                </span>
                <span className="shrink-0">{discount.amount}</span>
              </span>
            ) : null}
          </>
        )}
      </button>

      <div className="flex flex-wrap items-center gap-x-1 border-t border-slate-200 bg-slate-50 px-2 py-1">
        {opensInPlace ? (
          <CollapseTooltip action="expand">
            <Button
              variant="ghost"
              size="sm"
              className={cn(CARD_ACTION_CLASS_NAME, "text-slate-700")}
              aria-label={`Expand Invoice Item ${itemNumber}`}
              data-item-edit={index}
              onClick={onEdit}
            >
              <ChevronDown className="size-3.5" />
              Expand
            </Button>
          </CollapseTooltip>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className={cn(CARD_ACTION_CLASS_NAME, "text-slate-700")}
            aria-label={`Edit Invoice Item ${itemNumber}`}
            data-item-edit={index}
            onClick={onEdit}
          >
            <Pencil className="size-3.5" />
            Edit
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={cn(CARD_ACTION_CLASS_NAME, "text-slate-700")}
          disabled={!canDuplicate}
          aria-label={`Duplicate Invoice Item ${itemNumber}`}
          data-item-duplicate={index}
          onClick={onDuplicate}
        >
          <Copy className="size-3.5" />
          Duplicate
        </Button>
        {onDelete ? (
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              CARD_ACTION_CLASS_NAME,
              "ml-auto text-red-700 hover:bg-red-100 hover:text-red-700",
            )}
            aria-label={`Delete Invoice Item ${itemNumber}`}
            onClick={(event) => {
              onDelete(event.currentTarget);
            }}
          >
            <Trash2 className="size-3.5" />
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** The buttons in the card's strip: taller on phones, where they're tapped. */
export const CARD_ACTION_CLASS_NAME =
  "h-8 gap-1.5 px-2 text-[13px] font-normal hover:bg-slate-200/70 max-md:h-10";

interface InvoiceItemCardProps {
  control: Control<InvoiceData>;
  /** Position of the item in the `items` field array. */
  index: number;
  /** This item's validation errors, as the form passes them down. */
  itemErrors: unknown;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
  taxLabelText: string;
  /** Whether the invoice has room for one more item. */
  canDuplicate: boolean;
  /** Whether `onEdit` unfolds the fields in the card's place, so its button says Expand. */
  opensInPlace: boolean;
  /** Opens the item's fields: its dialog, or in place for a single item on desktop. */
  onEdit: () => void;
  /** Opens the dialog for a new item, filled in from this one. */
  onDuplicate: () => void;
  /** Asks to delete the item, with the button pressed; left out for the only item. */
  onDelete?: (trigger: HTMLButtonElement) => void;
}
