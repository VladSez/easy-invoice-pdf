import { PencilIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { type Control, Controller, useWatch } from "react-hook-form";

import {
  ITEM_COLUMN_LABEL_FIELDS,
  type ItemColumn,
  getDefaultItemColumnLabel,
  isAmountColumn,
} from "@/app/(main)/(app)/utils/item-column-labels";
import type { InvoiceData } from "@/app/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsPhoneWidth } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

/**
 * A column's label on item 1 (name, quantity, unit, unit price, or one of the amounts in
 * the amounts card), with an always-visible pencil that opens a small menu for that
 * column's heading in the PDF. The "In PDF" switch stays beside it: hiding the column is
 * the common action, renaming the rare one.
 *
 * On a phone the menu is a centered dialog, like the seller and buyer ones, rather than a
 * popover: the field takes focus as it opens, and a popover pinned under the label sits
 * on the sticky bottom bar and ends up behind the keyboard.
 *
 * On desktop a short tooltip says what the pencil does, since it could as well read as
 * "edit the amount". Phones get none: there is no hover, and the dialog's title says it.
 *
 * An empty heading prints the invoice language's own, so the menu shows that default as
 * the placeholder and in the help line.
 */
export function ColumnHeadingMenu({
  control,
  column,
  taxLabelText,
  className,
}: ColumnHeadingMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  // closing the menu hands focus back to the button, which would pop the tooltip up
  // over the label the user just renamed; it waits until the pointer or focus leaves
  const isTooltipSuppressedRef = useRef(false);

  const isPhone = useIsPhoneWidth() ?? false;

  const [language, template, customLabel] = useWatch({
    control,
    name: ["language", "template", ITEM_COLUMN_LABEL_FIELDS[column]],
  });

  const defaultLabel = getDefaultItemColumnLabel({
    invoiceData: { language, template, taxLabelText },
    column,
  });

  const uiLabel = getColumnUiLabel({ column, taxLabelText });

  const trimmedLabel = customLabel?.trim() ?? "";
  const shownLabel = trimmedLabel === "" ? uiLabel : trimmedLabel;

  // suggestions are English words, so only an English invoice gets them
  const suggestions =
    language === "en"
      ? getEnglishSuggestions({ column, defaultLabel, taxLabelText })
      : [];

  const triggerButton = (
    // the fill waits a beat before fading in, so sweeping the pointer across the label
    // doesn't flash a half-faded fill; leaving clears it at once. The delay list
    // matches the transition list: colors wait, the press scale doesn't
    <button
      type="button"
      className={cn(
        "-mx-1 inline-flex max-w-full items-center gap-1.5 rounded px-1 py-px text-left text-[13px] leading-4 text-slate-500 [transition:background-color_150ms_ease-out,color_150ms_ease-out,transform_150ms_ease-out] hover:bg-slate-200 hover:text-slate-950 hover:[transition-delay:60ms,60ms,0ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] data-[state=open]:bg-slate-200 data-[state=open]:text-slate-950",
        className,
      )}
      aria-label={`Rename the '${shownLabel}' column in the PDF`}
      data-testid={`${column}ColumnHeadingButton`}
    >
      {/* a tight line box keeps the hover fill clear of the amount below it;
          wraps rather than truncates, as the form column can be narrow */}
      <span className="min-w-0 [overflow-wrap:anywhere]">{shownLabel}</span>
      <PencilIcon aria-hidden="true" className="size-3.5 shrink-0" />
    </button>
  );

  const fields = (
    <HeadingFields
      control={control}
      column={column}
      defaultLabel={defaultLabel}
      suggestions={suggestions}
      isDialog={isPhone}
      onDone={() => {
        setIsOpen(false);
      }}
    />
  );

  if (isPhone) {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>{triggerButton}</DialogTrigger>

        <DialogContent
          // the footer stays put while the field and chips scroll, when the keyboard
          // leaves the dialog little room
          className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 [&>button:last-child]:top-3.5"
          data-testid={`${column}ColumnHeadingMenu`}
        >
          <DialogHeader className="shrink-0 border-b border-slate-200 px-5 py-4 text-left">
            <DialogTitle className="text-base">
              Rename the {lowerFirstWord(uiLabel)} column
            </DialogTitle>
            <DialogDescription>
              {isAmountColumn(column)
                ? "Its heading in the PDF\u2019s items table and VAT summary."
                : "Its heading in the PDF\u2019s items table."}
            </DialogDescription>
          </DialogHeader>

          {fields}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      {/* its own provider, for the delay: the app's opens tooltips at once */}
      <TooltipProvider delayDuration={500}>
        <Tooltip
          // never over the open menu
          open={isTooltipOpen && !isOpen}
          onOpenChange={(nextOpen) => {
            if (nextOpen && isTooltipSuppressedRef.current) return;

            setIsTooltipOpen(nextOpen);
          }}
        >
          <TooltipTrigger
            asChild
            onPointerLeave={() => {
              isTooltipSuppressedRef.current = false;
            }}
            onBlur={() => {
              isTooltipSuppressedRef.current = false;
            }}
          >
            <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="top" className="px-2 py-1 text-xs">
            Rename in PDF
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <PopoverContent
        align="start"
        className="flex w-72 flex-col gap-3 p-3"
        data-testid={`${column}ColumnHeadingMenu`}
        onCloseAutoFocus={() => {
          isTooltipSuppressedRef.current = true;
        }}
      >
        {fields}
      </PopoverContent>
    </Popover>
  );
}

/** The heading field, the suggestions and the menu's footer. */
function HeadingFields({
  control,
  column,
  defaultLabel,
  suggestions,
  isDialog,
  onDone,
}: HeadingFieldsProps) {
  const inputId = useId();
  const helpId = useId();

  return (
    <Controller
      name={ITEM_COLUMN_LABEL_FIELDS[column]}
      control={control}
      render={({ field }) => {
        const value = field.value ?? "";

        const hasTypedHeading = value.trim() !== "";

        const resetToDefault = () => {
          field.onChange("");

          // the button goes once the heading is empty, so focus moves
          // to the field rather than dropping out of the menu
          document.getElementById(inputId)?.focus();
        };

        const body = (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={inputId} className="text-[13px]">
                Heading in the PDF
              </Label>
              <Input
                {...field}
                value={value}
                id={inputId}
                placeholder={defaultLabel}
                maxLength={AMOUNT_LABEL_MAX_LENGTH}
                aria-describedby={helpId}
                className="h-9 max-md:text-base"
                onKeyDown={(event) => {
                  // Enter confirms, as the Done button does
                  if (event.key !== "Enter") return;

                  event.preventDefault();
                  onDone();
                }}
              />
              <p id={helpId} className="text-xs text-slate-500">
                Leave empty to use “{defaultLabel}” in the invoice&apos;s
                language.
              </p>
            </div>

            {suggestions.length > 0 ? (
              <div
                role="group"
                aria-label="Suggested headings"
                className="flex flex-wrap gap-1.5"
              >
                {suggestions.map((suggestion) => {
                  // the default is stored as empty, so it stays translated
                  const isDefault = suggestion === defaultLabel;
                  const isPressed = isDefault
                    ? value.trim() === ""
                    : value.trim() === suggestion;

                  return (
                    <button
                      key={suggestion}
                      type="button"
                      aria-pressed={isPressed}
                      onClick={() => {
                        field.onChange(isDefault ? "" : suggestion);
                      }}
                      className={cn(
                        "h-7 rounded-full border px-2.5 text-xs transition-[background-color,border-color,transform] active:scale-[0.97]",
                        isPressed
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </>
        );

        if (isDialog) {
          return (
            <>
              <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 py-4">
                {body}
              </div>

              {/* pinned under the scrolling body, side by side */}
              <DialogFooter className="shrink-0 flex-row gap-2 border-t border-slate-200 px-5 py-3">
                {hasTypedHeading ? (
                  <Button
                    variant="outline"
                    size="lg"
                    className="flex-1 px-4"
                    onClick={resetToDefault}
                  >
                    Reset to default
                  </Button>
                ) : null}
                <Button size="lg" className="flex-1" onClick={onDone}>
                  Done
                </Button>
              </DialogFooter>
            </>
          );
        }

        return (
          <>
            {body}

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5">
              {hasTypedHeading ? (
                <button
                  type="button"
                  onClick={resetToDefault}
                  className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-950"
                >
                  Reset to default
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onDone}
                className="h-8 rounded-lg bg-slate-900 px-3 text-[13px] font-medium text-white transition-transform hover:bg-slate-800 active:scale-[0.97]"
              >
                Done
              </button>
            </div>
          </>
        );
      }}
    />
  );
}

/**
 * One-tap headings for an English invoice. The first is the column's default, which the
 * field stores as empty so it stays translated if the language changes.
 */
function getEnglishSuggestions({
  column,
  defaultLabel,
  taxLabelText,
}: GetEnglishSuggestionsArgs) {
  const taxLabel = taxLabelText || "VAT";

  const others = {
    name: ["Description", "Item", "Service"],
    quantity: ["Quantity", "Qty", "Hours"],
    unit: ["Unit", "UoM"],
    unitPrice: [`Price excl. ${taxLabel}`, "Unit price", "Rate"],
    net: [`Amount excl. ${taxLabel}`, "Subtotal", "Net"],
    vat: [taxLabel, "Tax amount", "Tax"],
    gross: [`Amount incl. ${taxLabel}`, "Total", "Line total"],
  } satisfies Record<ItemColumn, string[]>;

  // a tax label of "Tax" would otherwise offer "Tax" twice
  return [...new Set([defaultLabel, ...others[column]])];
}

/**
 * The form's own name for a column, in the editor's language (English), shown until the
 * user types a heading.
 */
export function getColumnUiLabel({
  column,
  taxLabelText,
}: GetColumnUiLabelArgs) {
  switch (column) {
    case "name": {
      return "Name";
    }
    case "quantity": {
      return "Qty";
    }
    case "unit": {
      return "Unit";
    }
    case "unitPrice": {
      return "Unit price";
    }
    case "net": {
      return "Net amount";
    }
    case "vat": {
      return `${taxLabelText || "VAT"} amount`;
    }
    case "gross": {
      return "Gross amount";
    }
  }
}

/** "Gross amount" reads "gross amount" mid-sentence; a tax label like "VAT" keeps its case. */
function lowerFirstWord(label: string) {
  const [first = "", ...rest] = label.split(" ");
  const lowered = first === first.toUpperCase() ? first : first.toLowerCase();

  return [lowered, ...rest].join(" ");
}

/** Matches the schema's limit on the `*AmountColumnLabel` fields. */
const AMOUNT_LABEL_MAX_LENGTH = 40;

interface ColumnHeadingMenuProps {
  control: Control<InvoiceData>;
  /** Which column's heading the menu renames. */
  column: ItemColumn;
  /** The invoice's tax label, for the default heading and the suggestions that name it. */
  taxLabelText: string;
  /** Restyles the label button, e.g. to match a form field's label. */
  className?: string;
}

interface GetEnglishSuggestionsArgs {
  /** Which column the suggestions are for. */
  column: ItemColumn;
  /** The heading an empty field prints, offered first. */
  defaultLabel: string;
  /** The invoice's tax label, for the suggestions that name it. */
  taxLabelText: string;
}

interface GetColumnUiLabelArgs {
  /** Which column to name. */
  column: ItemColumn;
  /** The invoice's tax label, which names the tax amount. */
  taxLabelText: string;
}

interface HeadingFieldsProps {
  control: Control<InvoiceData>;
  /** Which column's heading field to edit. */
  column: ItemColumn;
  /** The heading an empty field prints, in the invoice's language. */
  defaultLabel: string;
  /** Headings offered as one-tap chips; empty when the invoice isn't in English. */
  suggestions: string[];
  /** In the phone's dialog: the body scrolls under a pinned footer of full-size buttons. */
  isDialog: boolean;
  /** Closes the menu, from the Done button or Enter in the field. */
  onDone: () => void;
}
