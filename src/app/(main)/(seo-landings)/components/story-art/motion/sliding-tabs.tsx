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
 * pill that slides under the picked one, its text turning white as the pill arrives. Only
 * the pill moves; whatever the tabs control swaps at once.
 *
 * The pill moves by `transform` (its width follows the tab), which every browser
 * composites smoothly. A clipped dark copy of the row, tried first, flickered in Safari
 * while its `clip-path` transitioned.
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

  useLayoutEffect(() => {
    const row = rowRef.current;

    const pill = pillRef.current;

    if (!row || !pill) {
      return;
    }

    const moveToSelected = () => {
      const tab =
        row.querySelectorAll<HTMLElement>("[data-tab]")[selectedIndex];

      if (!tab) {
        return;
      }

      pill.style.width = `${tab.offsetWidth}px`;

      pill.style.transform = `translate3d(${tab.offsetLeft}px, ${tab.offsetTop}px, 0)`;
    };

    if (row.dataset.pill === "ready") {
      moveToSelected();
    } else {
      // the first placement jumps straight there; only later moves slide
      pill.style.transition = "none";

      moveToSelected();

      void pill.offsetWidth;

      pill.style.transition = "";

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
      {/* the pill, under the tabs; hidden until placed, while the picked tab is dark itself */}
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 h-8 rounded-full bg-neutral-900 transition-[transform,width] duration-300 ease-in-out-strong will-change-transform group-data-[pill=ready]/tabs:visible motion-reduce:transition-none"
      />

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
              "relative inline-flex h-8 items-center justify-center rounded-full px-3.5 text-[13px] font-medium transition-[color,background-color,transform] duration-200 ease-out-strong active:scale-[0.97] motion-reduce:transition-none",
              // until the pill is placed, the picked tab carries the dark itself; only the
              // others take the hover wash, so the picked one never turns light
              isSelected
                ? "bg-neutral-900 text-white group-data-[pill=ready]/tabs:bg-transparent"
                : "text-stone-700 [@media(hover:hover)]:hover:bg-stone-100",
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
