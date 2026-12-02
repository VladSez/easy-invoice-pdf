import { PencilIcon } from "lucide-react";
import { useId, useState } from "react";
import { type Control, Controller, useWatch } from "react-hook-form";

import { getDefaultGrossAmountColumnLabel } from "@/app/(main)/(app)/utils/gross-amount-column-label";
import type { InvoiceData } from "@/app/schema";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * The gross amount label in the item's amounts card, with an always-visible pencil that
 * opens a small menu for the column's heading in the PDF. The "In PDF" switch stays on the
 * row beside it: hiding the column is the common action, renaming the rare one.
 *
 * An empty heading prints the invoice language's own, so the menu shows that default as
 * the placeholder and in the help line.
 */
export function GrossAmountHeadingMenu({
  control,
  taxLabelText,
}: GrossAmountHeadingMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const inputId = useId();
  const helpId = useId();

  const [language, customLabel] = useWatch({
    control,
    name: ["language", "grossAmountColumnLabel"],
  });

  const defaultLabel = getDefaultGrossAmountColumnLabel({
    language,
    taxLabelText,
  });

  const trimmedLabel = customLabel?.trim() ?? "";
  const isCustom = trimmedLabel !== "";
  const shownLabel = isCustom ? trimmedLabel : GROSS_AMOUNT_UI_LABEL;

  // suggestions are English words, so only an English invoice gets them
  const suggestions =
    language === "en" ? getEnglishSuggestions({ taxLabelText }) : [];

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        {/* the fill waits a beat before fading in, so sweeping the pointer across
            the label doesn't flash a half-faded fill; leaving clears it at once.
            The delay list matches the transition list: colors wait, the press scale doesn't */}
        <button
          type="button"
          className="group -mx-1 inline-flex max-w-full items-center gap-1.5 rounded px-1 py-px text-left text-[13px] leading-4 text-slate-500 [transition:background-color_150ms_ease-out,color_150ms_ease-out,transform_150ms_ease-out] hover:bg-slate-200 hover:text-slate-950 hover:[transition-delay:60ms,60ms,0ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] data-[state=open]:bg-slate-200 data-[state=open]:text-slate-950"
          aria-label={`Rename the '${shownLabel}' column in the PDF`}
          data-testid="grossAmountHeadingButton"
        >
          {/* a tight line box keeps the hover fill clear of the amount below it;
              wraps rather than truncates, as the form column can be narrow */}
          <span className="min-w-0 [overflow-wrap:anywhere]">{shownLabel}</span>
          {/* the pencil tilts as if about to write */}
          <PencilIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 transition-transform duration-200 ease-out motion-safe:group-hover:-translate-y-px motion-safe:group-hover:-rotate-12"
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="flex w-72 flex-col gap-3 p-3"
        data-testid="grossAmountHeadingMenu"
      >
        <Controller
          name="grossAmountColumnLabel"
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
                    maxLength={GROSS_AMOUNT_LABEL_MAX_LENGTH}
                    aria-describedby={helpId}
                    className="h-9 max-md:text-base"
                    onKeyDown={(event) => {
                      // Enter confirms, as the Done button does
                      if (event.key !== "Enter") return;

                      event.preventDefault();
                      setIsOpen(false);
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

                <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5">
                  {value.trim() ? (
                    <button
                      type="button"
                      onClick={() => {
                        field.onChange("");

                        // the button goes once the heading is empty, so focus moves
                        // to the field rather than dropping out of the menu
                        document.getElementById(inputId)?.focus();
                      }}
                      className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-950"
                    >
                      Reset to default
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                    }}
                    className="h-8 rounded-lg bg-slate-900 px-3 text-[13px] font-medium text-white transition-transform hover:bg-slate-800 active:scale-[0.97]"
                  >
                    Done
                  </button>
                </div>
              </>
            );
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function getEnglishSuggestions({ taxLabelText }: { taxLabelText: string }) {
  return [
    GROSS_AMOUNT_UI_LABEL,
    `Amount incl. ${taxLabelText || "VAT"}`,
    "Total",
    "Line total",
  ];
}

/** The card's own name for the column, in the editor's language (English). */
export const GROSS_AMOUNT_UI_LABEL = "Gross amount";

/** Matches the schema's limit on `grossAmountColumnLabel`. */
const GROSS_AMOUNT_LABEL_MAX_LENGTH = 40;

interface GrossAmountHeadingMenuProps {
  control: Control<InvoiceData>;
  /** The invoice's tax label, for the default heading and the "Amount incl." suggestion. */
  taxLabelText: string;
}
