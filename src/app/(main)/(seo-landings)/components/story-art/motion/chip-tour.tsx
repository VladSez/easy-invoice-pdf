"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { REPLAY_IN_PANEL_CORNER, ReplayButton } from "./replay-button";
import { SlidingTabs } from "./sliding-tabs";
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
 * Tabs over a panel. Once on screen it tours the options a single time and comes back to
 * the first, then a replay button offers the tour again. A tab pressed by the reader
 * picks it and ends the tour.
 *
 * The tabs are the shared `SlidingTabs`, so only their pill moves; the panel swaps at
 * once, with no fade between the two.
 *
 * Every panel is laid out in the same grid cell, so the scene is as tall as the tallest
 * and switching never moves the page. The panels are a picture to screen readers; the
 * tabs are real toggle buttons. Reduced Motion stays on the first option until a press.
 */
export function ChipTour({
  label,
  options,
  stepMs = DEFAULT_STEP_MS,
  panelClassName,
}: ChipTourProps) {
  const [picked, setPicked] = useState<number | null>(null);

  const [isHovered, setIsHovered] = useState(false);

  const tourMs = options.length * stepMs;

  const { ref, phase, elapsedMs, isReducedMotion, restart } = useSceneClock({
    durationMs: tourMs,
    isHeld: isHovered || picked !== null,
  });

  // past the last option the count wraps to 0: the tour ends back on the first
  const toured = Math.floor(elapsedMs / stepMs) % options.length;

  const index = picked ?? toured;

  const canReplay =
    !isReducedMotion && (picked !== null || elapsedMs >= tourMs);

  return (
    <div
      ref={ref}
      data-scene={phase}
      className="flex w-full max-w-[480px] flex-col gap-4"
      onPointerEnter={() => {
        setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
      }}
    >
      <div>
        <SlidingTabs
          label={label}
          options={options.map((option) => {
            return option.label;
          })}
          selectedIndex={index}
          onSelect={setPicked}
        />

        <ReplayButton
          isShown={canReplay}
          onReplay={() => {
            setPicked(null);

            restart();
          }}
          className={REPLAY_IN_PANEL_CORNER}
        />
      </div>

      <div aria-hidden="true" className={cn("grid", panelClassName)}>
        {options.map((option, optionIndex) => {
          const isShown = optionIndex === index;

          return (
            <div
              key={option.label}
              className={cn(
                "col-start-1 row-start-1",
                isShown ? null : "invisible",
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
