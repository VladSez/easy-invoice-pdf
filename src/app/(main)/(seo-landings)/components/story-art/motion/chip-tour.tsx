"use client";

import { RotateCcw } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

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
 * A row of chips over a panel. Once on screen it tours the options a single time and
 * comes back to the first, then a replay button offers the tour again. A chip pressed by
 * the reader picks it and ends the tour.
 *
 * The dark pill slides between chips: a dark copy of the row sits over the real one,
 * clipped to the picked chip, so the white text changes exactly where the pill is. The
 * old panel leaves quickly and the new one settles in a beat later, so the two never
 * show at once.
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

  const tourMs = options.length * stepMs;

  const { ref, elapsedMs, isReducedMotion, restart } = useSceneClock({
    durationMs: tourMs,
    isHeld: isHovered || picked !== null,
  });

  // past the last option the count wraps to 0: the tour ends back on the first
  const toured = Math.floor(elapsedMs / stepMs) % options.length;

  const index = picked ?? toured;

  const canReplay =
    !isReducedMotion && (picked !== null || elapsedMs >= tourMs);

  const rowRef = useRef<HTMLDivElement>(null);

  const pillRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;

    const pill = pillRef.current;

    if (!row || !pill) {
      return;
    }

    const clipToPicked = () => {
      const chip = row.querySelectorAll<HTMLElement>("[data-chip]")[index];

      if (!chip) {
        return;
      }

      const right = row.clientWidth - chip.offsetLeft - chip.offsetWidth;

      const bottom = row.clientHeight - chip.offsetTop - chip.offsetHeight;

      pill.style.clipPath = `inset(${chip.offsetTop}px ${right}px ${bottom}px ${chip.offsetLeft}px round 999px)`;
    };

    if (row.dataset.pill === "ready") {
      clipToPicked();
    } else {
      // the first placement jumps straight there; only later moves slide
      pill.style.transition = "none";

      clipToPicked();

      void pill.offsetWidth;

      pill.style.transition = "";

      row.dataset.pill = "ready";
    }

    const observer = new ResizeObserver(clipToPicked);

    observer.observe(row);

    return () => {
      observer.disconnect();
    };
  }, [index]);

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
      <div className="flex items-center justify-between gap-3">
        <div
          ref={rowRef}
          role="group"
          aria-label={label}
          className="group/chips relative inline-flex flex-wrap gap-1 rounded-[20px] bg-white p-1 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
        >
          {options.map((option, optionIndex) => {
            const isSelected = optionIndex === index;

            return (
              <button
                key={option.label}
                type="button"
                data-chip
                aria-pressed={isSelected}
                onClick={() => {
                  setPicked(optionIndex);
                }}
                className={cn(
                  CHIP,
                  "text-stone-700 transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.97] [@media(hover:hover)]:hover:bg-stone-100",
                  // until the pill below is placed, the chip carries the dark itself
                  isSelected
                    ? "bg-neutral-900 text-white group-data-[pill=ready]/chips:bg-transparent group-data-[pill=ready]/chips:text-stone-700"
                    : null,
                )}
              >
                {option.label}
              </button>
            );
          })}

          {/* the pill: the same row in dark, clipped to the picked chip */}
          <div
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute inset-0 flex flex-wrap gap-1 rounded-[20px] bg-neutral-900 p-1 text-white transition-[clip-path] duration-300 ease-in-out-strong group-data-[pill=ready]/chips:visible motion-reduce:transition-none"
          >
            {options.map((option) => {
              return (
                <span key={option.label} className={CHIP}>
                  {option.label}
                </span>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          aria-label="Replay"
          title="Replay"
          tabIndex={canReplay ? 0 : -1}
          aria-hidden={!canReplay}
          onClick={() => {
            setPicked(null);

            restart();
          }}
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-stone-600 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)] transition-[opacity,transform,color] duration-200 ease-out-strong active:scale-[0.94] [@media(hover:hover)]:hover:text-stone-900",
            canReplay
              ? "opacity-100"
              : "pointer-events-none scale-90 opacity-0",
          )}
        >
          <RotateCcw className="size-3.5" strokeWidth={2.2} />
        </button>
      </div>

      <div aria-hidden="true" className={cn("grid", panelClassName)}>
        {options.map((option, optionIndex) => {
          const isShown = optionIndex === index;

          return (
            <div
              key={option.label}
              className={cn(
                "col-start-1 row-start-1 transition-[opacity,transform,filter] ease-out-strong motion-reduce:transition-none",
                // leaving is quick; arriving waits for it, then settles from just below
                isShown
                  ? "delay-[90ms] translate-y-0 opacity-100 blur-0 duration-300"
                  : "pointer-events-none translate-y-1.5 scale-[0.99] opacity-0 blur-[2px] duration-150",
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

/** Both rows share it, so the dark copy lines up with the real chips to the pixel. */
const CHIP =
  "inline-flex h-8 items-center justify-center rounded-full px-3.5 text-[13px] font-medium";

const DEFAULT_STEP_MS = 2400;
