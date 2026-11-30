"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { MockField, MockSectionTitle } from "../shared";
import { ReplayButton } from "./replay-button";
import { useSceneClock } from "./use-scene-clock";

interface LanguagePickerSceneProps {
  /** The picker's rows, each with the PDF that language makes (drawn on the server). */
  options: readonly LanguagePickerOption[];
  /** The row picked before anything plays, which is also Reduced Motion's still frame. */
  startIndex: number;
  /** The currency field under the picker. */
  currencyLabel: string;
}

/**
 * The multi-language hero, acted out: the PDF language picker moves down its list on its
 * own, and the whole PDF beside it follows, every label and the number format with it.
 * It goes down the list once and comes back to where it started, then a replay button
 * offers it again. A click on a row picks it and stops the tour.
 *
 * Every language's PDF is drawn up front and stacked in one cell, so the scene is as tall
 * as the tallest of them and switching only fades one out and the next in.
 *
 * The rows are pressable with a pointer but left out of the tab order: the scene is a
 * picture to screen readers (its wrapper is `aria-hidden`), and the tour shows the same
 * thing without a press.
 */
export function LanguagePickerScene({
  options,
  startIndex,
  currencyLabel,
}: LanguagePickerSceneProps) {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  const [isHovered, setIsHovered] = useState(false);

  const tourMs = options.length * STEP_MS;

  const { ref, elapsedMs, isReducedMotion, restart } = useSceneClock({
    durationMs: tourMs,
    isHeld: isHovered || pickedIndex !== null,
  });

  // past the last row the count wraps: the tour ends back where it started
  const touredIndex =
    (startIndex + Math.floor(elapsedMs / STEP_MS)) % options.length;

  const canReplay =
    !isReducedMotion && (pickedIndex !== null || elapsedMs >= tourMs);

  const index = pickedIndex ?? touredIndex;

  const current = options[index];

  return (
    <div
      ref={ref}
      className="relative mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
      onPointerEnter={() => {
        setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
      }}
    >
      <div className="hidden flex-col gap-3 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="General Information" isOpen />
        <div className="flex flex-col gap-[5px] text-xs text-gray-900">
          PDF language
          <span className="flex justify-between rounded-md border border-sky-600 bg-white px-2.5 py-[7px] text-[13px] shadow-[0_0_0_3px_rgb(186_230_253)]">
            {current.label}
          </span>
        </div>
        <div className="relative flex flex-col rounded-lg border border-gray-200 p-1 text-[13px] text-gray-900 shadow-[0_12px_24px_-12px_rgba(0,0,0,.2)]">
          {/* one highlight that slides between rows, rather than one per row blinking */}
          <span
            aria-hidden="true"
            className="absolute inset-x-1 top-1 h-[30px] rounded-[5px] bg-sky-100 transition-transform duration-300 ease-out-strong motion-reduce:transition-none"
            style={{ transform: `translateY(${index * ROW_HEIGHT_PX}px)` }}
          />
          {options.map((option, optionIndex) => {
            const isPicked = optionIndex === index;

            return (
              <button
                key={option.language}
                type="button"
                tabIndex={-1}
                onClick={() => {
                  setPickedIndex(optionIndex);
                }}
                className="relative flex h-[30px] items-center justify-between rounded-[5px] px-2 text-left"
              >
                {option.label}
                <Check
                  className={cn(
                    "size-3.5 text-sky-600 transition-opacity duration-150",
                    isPicked ? "opacity-100" : "opacity-0",
                  )}
                  strokeWidth={2.6}
                />
              </button>
            );
          })}
        </div>
        <MockField label="Currency" value={currencyLabel} />
      </div>

      <div className="grid overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        {options.map((option, optionIndex) => {
          const isShown = optionIndex === index;

          return (
            <div
              key={option.language}
              lang={option.language}
              className={cn(
                "col-start-1 row-start-1 transition-[opacity,filter] ease-out-strong motion-reduce:transition-none",
                isShown
                  ? "opacity-100 blur-0 duration-200"
                  : "opacity-0 blur-[2px] duration-150",
              )}
            >
              {option.pdf}
            </div>
          );
        })}
      </div>
      <ReplayButton
        isShown={canReplay}
        onReplay={() => {
          setPickedIndex(null);

          restart();
        }}
        className="absolute bottom-3 right-3"
        isDecorative
      />
    </div>
  );
}

/** One row of the picker, with the PDF it makes. */
interface LanguagePickerOption {
  language: string;
  /** How the picker names it, e.g. "Spanish (Spain)". */
  label: string;
  pdf: React.ReactNode;
}

/** How long the tour rests on each language. */
const STEP_MS = 2400;

/** A row's height, which the highlight moves by. */
const ROW_HEIGHT_PX = 30;
