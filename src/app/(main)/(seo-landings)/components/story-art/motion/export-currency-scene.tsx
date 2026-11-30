"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { CARD, MockField } from "../shared";
import { REPLAY_IN_PANEL_CORNER, ReplayButton } from "./replay-button";
import { useSceneClock } from "./use-scene-clock";

interface ExportCurrencySceneProps {
  /** The picker's options, as the app names them ("USD $ United States Dollar"). */
  options: readonly { code: string; label: string }[];
  /** The total, as the default template prints it before the currency code. */
  amount: string;
  /** The total in words, up to where the currency code goes. */
  amountInWords: string;
  /** What follows the code in words, e.g. "56/100". */
  fraction: string;
}

/**
 * The currency step, acted out: the picker tours its options and the code after the
 * total, and in the amount in words, rolls to each one. The figure never moves, because
 * the app doesn't convert, which is the thing the step wants a reader to notice.
 *
 * It tours once and comes back to the first option, then a replay button offers it
 * again. The options are buttons, so a reader can pick one; that ends the tour. Reduced
 * Motion holds on the first option until then.
 */
export function ExportCurrencyScene({
  options,
  amount,
  amountInWords,
  fraction,
}: ExportCurrencySceneProps) {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  const [isHovered, setIsHovered] = useState(false);

  const tourMs = options.length * STEP_MS;

  const { ref, elapsedMs, isReducedMotion, restart } = useSceneClock({
    durationMs: tourMs,
    isHeld: isHovered || pickedIndex !== null,
  });

  // past the last option the count wraps to 0: the tour ends back on the first
  const touredIndex = Math.floor(elapsedMs / STEP_MS) % options.length;

  const canReplay =
    !isReducedMotion && (pickedIndex !== null || elapsedMs >= tourMs);

  const index = pickedIndex ?? touredIndex;

  const codes = options.map((option) => {
    return option.code;
  });

  return (
    <div
      ref={ref}
      className="flex w-full flex-wrap items-center gap-4"
      onPointerEnter={() => {
        setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
      }}
    >
      <div
        className={cn(
          CARD,
          "flex min-w-0 flex-[1_1_220px] flex-col gap-1.5 p-[18px]",
        )}
      >
        <MockField
          label="Currency"
          value={options[index].label}
          isSelect
          isFocused
        />
        <div
          role="group"
          aria-label="Currency"
          className="relative flex flex-col overflow-hidden rounded-lg border border-gray-200 text-[13px] text-slate-900"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-8 bg-slate-100 transition-transform duration-300 ease-out-strong motion-reduce:transition-none"
            style={{ transform: `translateY(${index * OPTION_HEIGHT_PX}px)` }}
          />
          {options.map((option, optionIndex) => {
            const isPicked = optionIndex === index;

            return (
              <button
                key={option.code}
                type="button"
                aria-pressed={isPicked}
                onClick={() => {
                  setPickedIndex(optionIndex);
                }}
                className={cn(
                  "relative h-8 truncate px-2.5 text-left",
                  isPicked ? "font-semibold" : null,
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* the PDF, a picture to screen readers like every drawing */}
      <div
        aria-hidden="true"
        className="min-w-0 flex-[1_1_200px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
      >
        <div className="inline-block bg-orange-50 text-xs font-bold underline">
          To pay: {amount}{" "}
          <RollingCode codes={codes} index={index} isUnderlined />
        </div>
        <div className="mt-1">
          Left to pay:{" "}
          <b>
            {amount} <RollingCode codes={codes} index={index} />
          </b>
        </div>
        <div className="mt-1">
          Amount in words:{" "}
          <b>
            {amountInWords} <RollingCode codes={codes} index={index} />{" "}
            {fraction}
          </b>
        </div>
      </div>
      <ReplayButton
        isShown={canReplay}
        onReplay={() => {
          setPickedIndex(null);

          restart();
        }}
        className={REPLAY_IN_PANEL_CORNER}
      />
    </div>
  );
}

interface RollingCodeProps {
  codes: readonly string[];
  index: number;
  /**
   * Underlines the code, for the underlined "To pay" line: the code's box is inline-flex,
   * which a parent's underline does not reach into.
   */
  isUnderlined?: boolean;
}

/** A currency code that rolls up to the next one, like a departures board. */
function RollingCode({ codes, index, isUnderlined }: RollingCodeProps) {
  return (
    <span className="inline-flex h-[1.25em] overflow-hidden align-bottom">
      <span
        className="flex flex-col transition-transform duration-300 ease-out-strong motion-reduce:transition-none"
        style={{ transform: `translateY(${-index * 1.25}em)` }}
      >
        {codes.map((code) => {
          return (
            <span
              key={code}
              className={cn(
                "h-[1.25em] leading-[1.25em]",
                isUnderlined ? "underline" : null,
              )}
            >
              {code}
            </span>
          );
        })}
      </span>
    </span>
  );
}

/** How long the tour rests on each currency. */
const STEP_MS = 2200;

/** An option's height (`h-8`), which the highlight moves by. */
const OPTION_HEIGHT_PX = 32;
