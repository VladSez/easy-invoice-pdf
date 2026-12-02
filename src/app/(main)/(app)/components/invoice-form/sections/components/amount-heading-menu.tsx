import * as DialogPrimitive from "@radix-ui/react-dialog";
import { PencilIcon } from "lucide-react";
import { useId, useState, useSyncExternalStore } from "react";
import { type Control, Controller, useWatch } from "react-hook-form";

import {
  AMOUNT_COLUMN_LABEL_FIELDS,
  type AmountColumn,
  getDefaultAmountColumnLabel,
} from "@/app/(main)/(app)/utils/amount-column-labels";
import type { InvoiceData } from "@/app/schema";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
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
import { useIsPhoneWidth } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

/**
 * An amount's label in the item's amounts card (net, tax or gross), with an always-visible
 * pencil that opens a small menu for that column's heading in the PDF. The "In PDF" switch stays on the
 * row beside it: hiding the column is the common action, renaming the rare one.
 *
 * On a phone the menu is a bottom sheet rather than a popover: the field takes focus as it
 * opens, and a popover pinned under the label would end up behind the keyboard.
 *
 * An empty heading prints the invoice language's own, so the menu shows that default as
 * the placeholder and in the help line.
 */
export function AmountHeadingMenu({
  control,
  column,
  taxLabelText,
}: AmountHeadingMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const isPhone = useIsPhoneWidth() ?? false;

  const [language, customLabel] = useWatch({
    control,
    name: ["language", AMOUNT_COLUMN_LABEL_FIELDS[column]],
  });

  const defaultLabel = getDefaultAmountColumnLabel({
    invoiceData: { language, taxLabelText },
    column,
  });

  const uiLabel = getAmountUiLabel({ column, taxLabelText });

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
      className="-mx-1 inline-flex max-w-full items-center gap-1.5 rounded px-1 py-px text-left text-[13px] leading-4 text-slate-500 [transition:background-color_150ms_ease-out,color_150ms_ease-out,transform_150ms_ease-out] hover:bg-slate-200 hover:text-slate-950 hover:[transition-delay:60ms,60ms,0ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] data-[state=open]:bg-slate-200 data-[state=open]:text-slate-950"
      aria-label={`Rename the '${shownLabel}' column in the PDF`}
      data-testid={`${column}AmountHeadingButton`}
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
      isSheet={isPhone}
      onDone={() => {
        setIsOpen(false);
      }}
    />
  );

  if (isPhone) {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>{triggerButton}</DialogTrigger>
        <DialogPortal>
          <DialogOverlay className="bg-black/40" />
          <HeadingSheet column={column} uiLabel={uiLabel}>
            {fields}
          </HeadingSheet>
        </DialogPortal>
      </Dialog>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>

      <PopoverContent
        align="start"
        className="flex w-72 flex-col gap-3 p-3"
        data-testid={`${column}AmountHeadingMenu`}
      >
        {fields}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The phone's sheet: full width, docked to the bottom of what is visible, so it sits
 * right above the keyboard once the field takes focus.
 */
function HeadingSheet({ column, uiLabel, children }: HeadingSheetProps) {
  const keyboardInset = useKeyboardInset();

  return (
    <DialogPrimitive.Content
      // `bottom` follows the keyboard; the sheet itself never scrolls the page
      style={{ bottom: keyboardInset }}
      className="fixed inset-x-0 z-[101] flex max-h-[85svh] flex-col gap-4 overflow-y-auto rounded-t-2xl bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.18)] duration-200 focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom"
      data-testid={`${column}AmountHeadingMenu`}
    >
      <div
        aria-hidden="true"
        className="mx-auto h-1 w-9 shrink-0 rounded-full bg-slate-300"
      />
      <div className="flex flex-col gap-0.5">
        <DialogTitle className="text-[17px] font-semibold leading-snug">
          Rename the {lowerFirstWord(uiLabel)} column
        </DialogTitle>
        <DialogDescription className="text-[13px]">
          Its heading in the PDF&apos;s items table and VAT summary.
        </DialogDescription>
      </div>
      {children}
    </DialogPrimitive.Content>
  );
}

/** The heading field, the suggestions and the menu's footer, shared by popover and sheet. */
function HeadingFields({
  control,
  column,
  defaultLabel,
  suggestions,
  isSheet,
  onDone,
}: HeadingFieldsProps) {
  const inputId = useId();
  const helpId = useId();

  return (
    <Controller
      name={AMOUNT_COLUMN_LABEL_FIELDS[column]}
      control={control}
      render={({ field }) => {
        const value = field.value ?? "";

        return (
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
                className={cn(
                  "max-md:text-base",
                  isSheet ? "h-11 rounded-lg" : "h-9",
                )}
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
                className={cn("flex flex-wrap", isSheet ? "gap-2" : "gap-1.5")}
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
                        "rounded-full border transition-[background-color,border-color,transform] active:scale-[0.97]",
                        isSheet ? "h-9 px-3.5 text-sm" : "h-7 px-2.5 text-xs",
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

            <div
              className={cn(
                "flex items-center gap-3",
                isSheet
                  ? "flex-col-reverse items-stretch"
                  : "justify-between border-t border-slate-200 pt-2.5",
              )}
            >
              {value.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    field.onChange("");

                    // the button goes once the heading is empty, so focus moves
                    // to the field rather than dropping out of the menu
                    document.getElementById(inputId)?.focus();
                  }}
                  className={cn(
                    "text-xs text-slate-500 underline underline-offset-2 hover:text-slate-950",
                    isSheet && "h-9 text-sm",
                  )}
                >
                  Reset to default
                </button>
              ) : isSheet ? null : (
                <span />
              )}
              <button
                type="button"
                onClick={onDone}
                className={cn(
                  "rounded-lg bg-slate-900 font-medium text-white transition-transform hover:bg-slate-800 active:scale-[0.97]",
                  isSheet ? "h-11 text-[15px]" : "h-8 px-3 text-[13px]",
                )}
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
 * How far the on-screen keyboard reaches up from the bottom of the layout viewport.
 *
 * iOS Safari and Android Chrome open the keyboard over the page without resizing it, so
 * a `bottom: 0` element stays behind the keyboard; the visual viewport is what shrinks.
 */
function useKeyboardInset() {
  return useSyncExternalStore(
    subscribeToVisualViewport,
    getKeyboardInset,
    getNoKeyboardInset,
  );
}

function subscribeToVisualViewport(onChange: () => void) {
  const viewport = window.visualViewport;

  if (!viewport) {
    return () => {
      // nothing to unsubscribe from
    };
  }

  viewport.addEventListener("resize", onChange);
  viewport.addEventListener("scroll", onChange);

  return () => {
    viewport.removeEventListener("resize", onChange);
    viewport.removeEventListener("scroll", onChange);
  };
}

function getKeyboardInset() {
  const viewport = window.visualViewport;

  if (!viewport) return 0;

  const inset = window.innerHeight - viewport.height - viewport.offsetTop;

  // rounded, so sub-pixel zoom noise doesn't re-render the sheet
  return Math.max(0, Math.round(inset));
}

function getNoKeyboardInset() {
  return 0;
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
    net: [`Amount excl. ${taxLabel}`, "Subtotal", "Net"],
    vat: [taxLabel, "Tax amount", "Tax"],
    gross: [`Amount incl. ${taxLabel}`, "Total", "Line total"],
  } satisfies Record<AmountColumn, string[]>;

  // a tax label of "Tax" would otherwise offer "Tax" twice
  return [...new Set([defaultLabel, ...others[column]])];
}

/**
 * The card's own name for an amount, in the editor's language (English), shown until the
 * user types a heading.
 */
export function getAmountUiLabel({
  column,
  taxLabelText,
}: GetAmountUiLabelArgs) {
  switch (column) {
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

interface AmountHeadingMenuProps {
  control: Control<InvoiceData>;
  /** Which amount's heading the menu renames. */
  column: AmountColumn;
  /** The invoice's tax label, for the default heading and the suggestions that name it. */
  taxLabelText: string;
}

interface HeadingSheetProps {
  /** Which amount's heading the sheet renames, for its test id. */
  column: AmountColumn;
  /** The column's name in the editor, for the sheet's title. */
  uiLabel: string;
  children: React.ReactNode;
}

interface GetEnglishSuggestionsArgs {
  /** Which amount the suggestions are for. */
  column: AmountColumn;
  /** The heading an empty field prints, offered first. */
  defaultLabel: string;
  /** The invoice's tax label, for the suggestions that name it. */
  taxLabelText: string;
}

interface GetAmountUiLabelArgs {
  /** Which amount to name. */
  column: AmountColumn;
  /** The invoice's tax label, which names the tax amount. */
  taxLabelText: string;
}

interface HeadingFieldsProps {
  control: Control<InvoiceData>;
  /** Which amount's heading field to edit. */
  column: AmountColumn;
  /** The heading an empty field prints, in the invoice's language. */
  defaultLabel: string;
  /** Headings offered as one-tap chips; empty when the invoice isn't in English. */
  suggestions: string[];
  /** Larger targets and a stacked footer for the phone's bottom sheet. */
  isSheet: boolean;
  /** Closes the menu, from the Done button or Enter in the field. */
  onDone: () => void;
}
