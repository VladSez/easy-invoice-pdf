import { type Control, useWatch } from "react-hook-form";

import { PdfColumnSwitch } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-column-switch";
import {
  PdfLabelMenu,
  getPdfLabelUiName,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
import { formatAmount } from "@/app/(main)/(app)/utils/format-amount";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import type { AmountColumn } from "@/app/(main)/(app)/utils/item-column-labels";
import { getItemAmountBeforeDiscount } from "@/app/(main)/(app)/utils/item-discount";
import type {
  InvoiceData,
  InvoiceItemData,
  SupportedCurrencies,
  SupportedNumberFormatLocale,
} from "@/app/schema";
import { cn } from "@/lib/utils";

/**
 * The calculated end of an item: what the discount took off, then the net, tax and
 * gross amounts (with tax). Read-only text rather than disabled inputs, since nobody types here.
 * A column left out of the PDF keeps its value, greyed.
 */
export function ItemAmountsCard({
  control,
  index,
  currency,
  template,
  numberFormatLocale,
  taxLabelText,
  showColumnSwitches,
  showGrossHeadingMenu,
  hiddenColumns,
  isDiscountValueInvalid,
}: ItemAmountsCardProps) {
  const [
    discountType,
    discountValue,
    discountAmount,
    discountLabel,
    netAmount,
    vatAmount,
    preTaxAmount,
  ] = useWatch({
    control,
    name: [
      `items.${index}.discountType`,
      `items.${index}.discountValue`,
      `items.${index}.discountAmount`,
      `items.${index}.discountLabel`,
      `items.${index}.netAmount`,
      `items.${index}.vatAmount`,
      `items.${index}.preTaxAmount`,
    ],
  });

  const typedLabels = useWatch({
    control,
    name: [
      "netAmountColumnLabel",
      "vatAmountColumnLabel",
      "grossAmountColumnLabel",
    ],
  });

  // a typed heading prints in the default template, and the gross one in the Stripe
  // template's "Amount" column too, so the card names it only where it prints
  const isTypedLabelPrinted = (column: AmountColumn) => {
    return template === "default" || column === "gross";
  };

  const getLabel = ({ column, typedLabel }: GetLabelArgs) => {
    const trimmed = typedLabel?.trim() ?? "";

    if (isTypedLabelPrinted(column) && trimmed) {
      return trimmed;
    }

    // the Stripe template prints the gross amount under its own "Amount"
    return template === "stripe" && column === "gross"
      ? STRIPE_AMOUNT_UI_NAME
      : getPdfLabelUiName({ target: column, taxLabelText });
  };

  const formatMoney = (value: number) => {
    return formatMoneyForTemplate({
      amount: value,
      currency,
      numberFormatLocale,
      template,
    });
  };

  // from the amounts `ItemTotalsSync` last wrote, not the live qty and price: while either
  // is invalid (a cleared price) the sync holds the old amounts, and a subtotal from the
  // live fields would show beside a discount from that older calculation
  const subtotal = getItemAmountBeforeDiscount({ netAmount, discountAmount });

  // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- `<Input type="number">` gives back strings at runtime, the schema types say number
  const discountNumber = Number(discountValue) || 0;

  // named as the PDF names it: the item's own label, or "Discount", plus the rate when
  // it is a percentage. A fixed discount's amount is already on the right.
  const discountName = discountLabel?.trim() || "Discount";

  // the rate as typed, unless the field rejects it (500%): the amounts below come from the
  // last valid calculation, so an invalid rate beside them would contradict them
  const discountTitle =
    discountType === "percentage" && !isDiscountValueInvalid
      ? `${discountName} ${formatAmount({ amount: discountNumber, numberFormatLocale, minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`
      : discountName;

  const columns = [
    {
      key: "net",
      label: getLabel({ column: "net", typedLabel: typedLabels[0] }),
      value: netAmount,
      testId: `itemNetAmount${index}`,
      column: "netAmountFieldIsVisible",
      isHidden: hiddenColumns.netAmount,
      ariaLabel: `Show the 'Net Amount' Column in the PDF for item ${index + 1}`,
      tooltip: 'Show the "Net Amount" Column in the PDF',
    },
    {
      key: "vat",
      label: getLabel({ column: "vat", typedLabel: typedLabels[1] }),
      value: vatAmount,
      testId: `itemVatAmount${index}`,
      column: "vatAmountFieldIsVisible",
      isHidden: hiddenColumns.vatAmount,
      ariaLabel: `Show the '${taxLabelText} Amount' Column in the PDF for item ${index + 1}`,
      tooltip: `Show the "${taxLabelText} Amount" Column in the PDF`,
    },
    {
      key: "gross",
      label: getLabel({ column: "gross", typedLabel: typedLabels[2] }),
      value: preTaxAmount,
      testId: `itemPreTaxAmount${index}`,
      column: "preTaxAmountFieldIsVisible",
      isHidden: hiddenColumns.preTaxAmount,
      ariaLabel: `Show the 'Gross Amount' Column in the PDF for item ${index + 1}`,
      tooltip: 'Show the "Gross Amount" Column in the PDF',
    },
  ] as const satisfies ReadonlyArray<{
    key: AmountColumn;
    label: string;
    value: number;
    testId: string;
    column: Extract<keyof InvoiceItemData, `${string}FieldIsVisible`>;
    isHidden: boolean;
    ariaLabel: string;
    tooltip: string;
  }>;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 tabular-nums">
      {/* tinted in the discount's green, so it reads as an adjustment to the line
          rather than one more total */}
      {discountAmount > 0 ? (
        <div
          className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50 px-3 py-2"
          data-testid={`itemDiscountSummary${index}`}
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="break-words text-[13px] font-semibold text-emerald-800">
              {discountTitle}
            </span>
            <span className="text-xs text-emerald-700">
              of {formatMoney(subtotal)} subtotal
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-[15px] font-semibold text-emerald-700">
            −{formatMoney(discountAmount)}
          </span>
        </div>
      ) : null}

      {/* one row per amount: the label over its value, the switch beside both */}
      <dl>
        {columns.map((column, columnIndex) => {
          return (
            <div
              key={column.key}
              className={cn(
                "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-2",
                columnIndex > 0 && "border-t border-slate-200",
              )}
            >
              <dt
                // a long unbroken heading wraps on every item, as item 1's chip does
                className="min-w-0 pb-1 text-[13px] text-slate-500 [overflow-wrap:anywhere]"
              >
                {/* headings are renamed on item 1: all three in the default template,
                    and the gross one, the Stripe template's "Amount", in both */}
                {showColumnSwitches ||
                (showGrossHeadingMenu && column.key === "gross") ? (
                  <PdfLabelMenu
                    control={control}
                    target={column.key}
                    taxLabelText={taxLabelText}
                  />
                ) : (
                  column.label
                )}
              </dt>
              <dd
                className={cn(
                  "col-start-1 break-words text-[15px] transition-colors",
                  column.key === "gross" && "font-semibold",
                  column.isHidden ? "text-slate-500" : "text-slate-950",
                )}
                data-testid={column.testId}
              >
                {formatMoney(column.value)}
              </dd>
              {showColumnSwitches ? (
                <dd className="col-start-2 row-span-2 row-start-1">
                  <PdfColumnSwitch
                    control={control}
                    column={column.column}
                    ariaLabel={column.ariaLabel}
                    tooltip={column.tooltip}
                  />
                </dd>
              ) : null}
            </div>
          );
        })}
      </dl>

      {/* the switches sit on item 1 alone yet act on the whole table, which they don't
          say by themselves */}
      {showColumnSwitches ? (
        <p className="border-t border-slate-200 px-3 py-2 text-xs text-slate-500">
          Each switch shows or hides that column in the PDF, for every item.
        </p>
      ) : null}
    </div>
  );
}

/** The form's name for the Stripe template's gross column, as the PDF heads it in English. */
const STRIPE_AMOUNT_UI_NAME = "Amount";

interface GetLabelArgs {
  /** Which amount to name. */
  column: AmountColumn;
  /** The heading the user typed for it, if any. */
  typedLabel: string | undefined;
}

interface ItemAmountsCardProps {
  control: Control<InvoiceData>;
  /** Position of the item in the `items` field array. */
  index: number;
  currency: SupportedCurrencies;
  template: InvoiceData["template"];
  /** The invoice's number format, already resolved against its language. */
  numberFormatLocale: SupportedNumberFormatLocale;
  taxLabelText: string;
  /** Show the "In PDF" switches: on the first item, for the default template. */
  showColumnSwitches: boolean;
  /**
   * Show the gross heading's rename menu: on the first item, in either template, since
   * the Stripe template prints it over its "Amount" column.
   */
  showGrossHeadingMenu: boolean;
  /** The discount value field shows an error, so its rate isn't the one in the amounts. */
  isDiscountValueInvalid: boolean;
  /** Which amount columns the PDF leaves out, so their values grey. */
  hiddenColumns: {
    netAmount: boolean;
    vatAmount: boolean;
    preTaxAmount: boolean;
  };
}
