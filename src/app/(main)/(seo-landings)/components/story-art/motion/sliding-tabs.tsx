"use client";

import { useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

interface SlidingTabsProps {
  /** What the tabs choose between, for screen readers, e.g. "Currency". */
  label: string;
  /** Each tab's text, which is also its key. */
  options: readonly string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  className?: string;
}

/**
 * The one tab control every SEO drawing uses: a white row of toggle buttons with a dark
 * pill that slides over the picked one. Only the pill moves; whatever the tabs control
 * swaps at once.
 *
 * The pill carries a white copy of the labels, cut to its shape, so a label turns white
 * exactly where the pill's edge crosses it (half dark, half white mid-slide) instead of
 * fading on its own clock. The pill moves by `transform` and its copy moves the opposite
 * way by `transform`, so the labels stay put while the pill's rounded, overflow-hidden
 * box sweeps across them.
 *
 * Both are `transform` on purpose. Cutting the copy with a transitioning `clip-path`
 * flickered: the browser composites the pill's `transform` off the main thread but runs
 * the `clip-path` on it, so whenever the main thread was busy (the click re-renders the
 * drawing) the cut fell behind the pill and the labels blinked. Safari flickered on the
 * `clip-path` transition even when idle.
 */
export function SlidingTabs({
  label,
  options,
  selectedIndex,
  onSelect,
  className,
}: SlidingTabsProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  const pillRef = useRef<HTMLSpanElement>(null);

  const labelsRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;

    const pill = pillRef.current;

    const labels = labelsRef.current;

    if (!row || !pill || !labels) {
      return;
    }

    const moveToSelected = () => {
      const tab =
        row.querySelectorAll<HTMLElement>("[data-tab]")[selectedIndex];

      if (!tab) {
        return;
      }

      // the copy must wrap exactly like the row. At the row's own reported width a row
      // that fits to the sub-pixel wraps its last label anyway (rounding), so give it a
      // pixel of slack; the labels are start-aligned, so the spare pixel moves nothing
      labels.style.width = `calc(${getComputedStyle(row).width} + ${LABELS_WIDTH_SLACK_PX}px)`;

      pill.style.width = `${tab.offsetWidth}px`;

      pill.style.transform = `translate3d(${tab.offsetLeft}px, ${tab.offsetTop}px, 0)`;

      labels.style.transform = `translate3d(${-tab.offsetLeft}px, ${-tab.offsetTop}px, 0)`;
    };

    if (row.dataset.pill === "ready") {
      moveToSelected();
    } else {
      // the first placement jumps straight there; only later moves slide
      pill.style.transition = "none";

      labels.style.transition = "none";

      moveToSelected();

      void pill.offsetWidth;

      pill.style.transition = "";

      labels.style.transition = "";

      row.dataset.pill = "ready";
    }

    const observer = new ResizeObserver(moveToSelected);

    observer.observe(row);

    return () => {
      observer.disconnect();
    };
  }, [selectedIndex]);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={label}
      className={cn(
        "group/tabs relative inline-flex flex-wrap gap-1 self-start rounded-[20px] bg-white p-1 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]",
        className,
      )}
    >
      {options.map((option, index) => {
        const isSelected = index === selectedIndex;

        return (
          <button
            key={option}
            type="button"
            data-tab
            aria-pressed={isSelected}
            onClick={() => {
              onSelect(index);
            }}
            className={cn(
              TAB_CLASS,
              "text-stone-700 transition-[background-color,transform] duration-200 ease-out-strong active:scale-[0.97] motion-reduce:transition-none",
              // until the pill is placed, the picked tab carries the dark itself; only the
              // others take the hover wash, so the picked one never turns light
              isSelected
                ? "bg-neutral-900 text-white group-data-[pill=ready]/tabs:bg-transparent group-data-[pill=ready]/tabs:text-stone-700"
                : "[@media(hover:hover)]:hover:bg-stone-100",
            )}
          >
            {option}
          </button>
        );
      })}

      {/*
        the pill, over the tabs so a fading hover wash never covers it; clicks pass through.
        Hidden until placed, while the picked tab is dark itself.
      */}
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 z-[1] h-8 overflow-hidden rounded-full bg-neutral-900 transition-[transform,width] duration-300 ease-in-out-strong will-change-transform group-data-[pill=ready]/tabs:visible motion-reduce:transition-none"
      >
        {/* the white copy of the labels, laid out like the row and held still under the pill */}
        <span
          ref={labelsRef}
          className="absolute left-0 top-0 flex flex-wrap gap-1 p-1 transition-transform duration-300 ease-in-out-strong motion-reduce:transition-none"
        >
          {options.map((option) => {
            return (
              <span key={option} className={cn(TAB_CLASS, "text-white")}>
                {option}
              </span>
            );
          })}
        </span>
      </span>
    </div>
  );
}

/** What a tab and its white copy share, so the copy lands on the tab pixel for pixel. */
const TAB_CLASS =
  "relative inline-flex h-8 items-center justify-center rounded-full px-3.5 text-[13px] font-medium";

/** Extra width for the white copy, so sub-pixel rounding never wraps it sooner than the row. */
const LABELS_WIDTH_SLACK_PX = 1;
