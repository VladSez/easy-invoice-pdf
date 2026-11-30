"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { useSceneClock } from "./use-scene-clock";

interface ChipTourProps {
  /** What the chips choose between, for screen readers, e.g. "Currency". */
  label: string;
  /** Each chip and the panel it shows, drawn on the server. */
  options: readonly ChipTourOption[];
  /** How long the tour rests on each option. */
  stepMs?: number;
  /** The panels' wrapper, e.g. a drawn PDF's frame. */
  panelClassName?: string;
}

/**
 * A row of chips over a panel, touring the options on its own while on screen: each
 * chip's panel fades in as the last fades out. A chip pressed by the reader picks it and
 * ends the tour.
 *
 * Every panel is laid out in the same grid cell, so the scene is as tall as the tallest
 * and switching never moves the page. The panels are a picture to screen readers; the
 * chips are real toggle buttons. Reduced Motion stays on the first option until a press.
 */
export function ChipTour({
  label,
  options,
  stepMs = DEFAULT_STEP_MS,
  panelClassName,
}: ChipTourProps) {
  const [picked, setPicked] = useState<number | null>(null);

  const [isHovered, setIsHovered] = useState(false);

  const { ref, elapsedMs, isReducedMotion } = useSceneClock({
    durationMs: options.length * stepMs,
    isLooping: true,
    isHeld: isHovered || picked !== null,
  });

  const toured = isReducedMotion
    ? 0
    : Math.floor(elapsedMs / stepMs) % options.length;

  const index = picked ?? toured;

  return (
    <div
      ref={ref}
      className="flex w-full max-w-[480px] flex-col gap-4"
      onPointerEnter={() => {
        setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
      }}
    >
      <div
        role="group"
        aria-label={label}
        className="inline-flex flex-wrap gap-1 self-start rounded-[20px] bg-white p-1 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
      >
        {options.map((option, optionIndex) => {
          const isSelected = optionIndex === index;

          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setPicked(optionIndex);
              }}
              className={cn(
                "h-8 rounded-full px-3.5 text-[13px] transition-colors duration-150",
                isSelected
                  ? "bg-neutral-900 font-semibold text-white"
                  : "text-stone-700 hover:bg-stone-100",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div aria-hidden="true" className={cn("grid", panelClassName)}>
        {options.map((option, optionIndex) => {
          const isShown = optionIndex === index;

          return (
            <div
              key={option.label}
              className={cn(
                "col-start-1 row-start-1 transition-[opacity,transform] duration-300 ease-out-strong motion-reduce:transition-none",
                isShown ? "opacity-100" : "translate-y-1 opacity-0",
              )}
            >
              {option.panel}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** One chip of a `ChipTour`. */
interface ChipTourOption {
  label: string;
  panel: React.ReactNode;
}

const DEFAULT_STEP_MS = 2400;
