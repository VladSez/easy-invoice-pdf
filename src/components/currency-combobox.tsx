"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";

import {
  CURRENCY_COMBOBOX_GROUPS,
  CURRENCY_SYMBOLS,
  CURRENCY_TO_LABEL,
  type SupportedCurrencies,
} from "@/app/schema";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * Currency Combobox component
 * allows to select and search for currencies from a list of groups
 *  - https://ui.shadcn.com/docs/components/radix/combobox
 *  - https://v3.shadcn.com/docs/components/combobox
 *
 */
export function CurrencyCombobox({
  id = "",
  value,
  onChange,
  hasError = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
}) {
  const [open, setOpen] = useState(false);

  // State to keep track of the currently highlighted currency in the combobox list (for keyboard navigation and focus handling)
  const [highlightedValue, setHighlightedValue] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const commandRef = useRef<HTMLDivElement>(null);

  /**
   * Effect: Scrolls the currently selected currency into view when the combobox popover is opened (better UX).
   *
   * - When the popover is open and a currency is selected (`value`), this effect finds the
   *   selected currency item in the list and scrolls it into the center of the visible area.
   * - Uses `requestAnimationFrame` to ensure the DOM is ready for manipulation, providing a smooth UI experience.
   * - Relies on a `data-selected-currency="true"` attribute to identify the correct item.
   *
   * Dependencies: Runs on changes to `open` or `value`.
   */
  useEffect(() => {
    // oxlint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!open || !value) return;

    requestAnimationFrame(() => {
      const list = listRef.current;
      if (!list) return;

      const selected = list.querySelector<HTMLElement>(
        `[data-selected-currency="true"]`,
      );
      selected?.scrollIntoView({ block: "center" });
    });
  }, [open, value]);

  /**
   * Scrolls the list of currencies to the top (better UX).
   *
   * This function is used to reset the CommandList scroll position to the top,
   * such as after changing the search query in the currency combobox.
   * It schedules the scroll using requestAnimationFrame for smooth UI updates.
   */
  const scrollListToTop = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: 0 });
    });
  }, []);

  return (
    <>
      {/* hidden input to save the currency value in the form (for better testing) */}
      <input type="hidden" name="currency" value={value ?? ""} />
      <Popover
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);

          // When the popover opens and a currency is already selected (`value` is truthy), we want the search box to have that currency's "search label" highlighted so it's in view.
          // We create a label in the expected display format: "{currency code} {symbol} {full name}".
          // This helps keyboard users by focusing the current selection, and gives visual feedback as soon as the picker opens.
          if (isOpen && value) {
            const currencySymbol =
              CURRENCY_SYMBOLS[value as SupportedCurrencies];
            const currencyFullName =
              CURRENCY_TO_LABEL[value as SupportedCurrencies];
            // Example searchLabel for USD: "USD $ US Dollar"
            const searchLabel = `${value} ${currencySymbol} ${currencyFullName}`;
            setHighlightedValue(searchLabel);
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-listbox`}
            className={cn(
              "w-full !scale-100 justify-between rounded-md border border-gray-300 bg-white pl-3 pr-2 text-sm font-normal text-slate-950 shadow-sm shadow-black/5 !outline-none transition-all hover:bg-slate-100/80 focus-visible:!border-2 focus-visible:!border-indigo-600 focus-visible:!ring-2 focus-visible:!ring-indigo-200 focus-visible:!ring-opacity-50 focus-visible:!ring-offset-1",
              hasError && "border-red-500",
            )}
          >
            {value ? (
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate">
                  {value} {CURRENCY_SYMBOLS[value as SupportedCurrencies]}{" "}
                  {CURRENCY_TO_LABEL[value as SupportedCurrencies]}
                </span>
              </span>
            ) : (
              <span className="text-slate-500">Select currency</span>
            )}
            <ChevronsUpDownIcon
              className="shrink-0 text-slate-500/80 peer-disabled:opacity-50 dark:text-slate-400/80"
              size={16}
              strokeWidth={2}
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          id={`${id}-listbox`}
          // shrinks the list, never the search box, when there's less room than the
          // full list needs, so the box can't end up past the screen's edge
          className="flex max-h-[var(--radix-popover-content-available-height)] w-full min-w-[var(--radix-popper-anchor-width)] flex-col border border-slate-300 p-0"
          align="start"
          // on a phone, focusing the search box pops up the keyboard, which leaves
          // too little room below the trigger: the list flips above it and the box
          // ends up off screen. Focus the list instead and let a tap on the box
          // open the keyboard. The list's root handles the arrow keys and Enter, so
          // an attached keyboard can still pick a currency straight away
          onOpenAutoFocus={(event) => {
            if (!window.matchMedia(COARSE_POINTER_QUERY).matches) return;

            event.preventDefault();
            commandRef.current?.focus();
          }}
        >
          <Command
            ref={commandRef}
            className="min-h-0"
            loop
            value={highlightedValue}
            onValueChange={setHighlightedValue}
          >
            <CommandInput
              placeholder="Search currency..."
              onValueChange={scrollListToTop}
            />
            <CommandList ref={listRef} className="min-h-0">
              <CommandEmpty>No currencies found.</CommandEmpty>
              {CURRENCY_COMBOBOX_GROUPS.map((group) => {
                return (
                  <Fragment key={group.value}>
                    <CommandGroup heading={group.value}>
                      {group.items.map((item) => {
                        const isSelectedCurrency = value === item.code;

                        return (
                          <CommandItem
                            key={item.code}
                            value={item.searchLabel}
                            onSelect={() => {
                              onChange(item.code);
                              setOpen(false);
                            }}
                            data-selected-currency={
                              isSelectedCurrency || undefined
                            }
                            className={cn(
                              "mb-0.5 active:bg-slate-200/80",
                              isSelectedCurrency &&
                                "!bg-indigo-50 !text-indigo-900 hover:!bg-indigo-50/80 hover:!text-indigo-900/90 active:!bg-indigo-100",
                            )}
                          >
                            {item.code} {CURRENCY_SYMBOLS[item.code]}{" "}
                            {CURRENCY_TO_LABEL[item.code]}
                            {isSelectedCurrency ? (
                              <CheckIcon size={16} className="ml-auto" />
                            ) : null}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </Fragment>
                );
              })}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}

/** Matches devices whose main pointer is a finger, i.e. phones and tablets. */
const COARSE_POINTER_QUERY = "(pointer: coarse)";
