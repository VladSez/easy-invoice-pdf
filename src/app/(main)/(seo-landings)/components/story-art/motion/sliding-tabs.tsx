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
 * pill that slides to the picked one. The pill is a dark copy of the row clipped to the
 * picked tab, so the white text changes exactly where the pill is, with no colour fading
 * on either side. Only the pill moves; whatever the tabs control swaps at once.
 */
export function SlidingTabs({
  label,
  options,
  selectedIndex,
  onSelect,
  className,
}: SlidingTabsProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  const pillRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;

    const pill = pillRef.current;

    if (!row || !pill) {
      return;
    }

    const clipToSelected = () => {
      const tab =
        row.querySelectorAll<HTMLElement>("[data-tab]")[selectedIndex];

      if (!tab) {
        return;
      }

      const right = row.clientWidth - tab.offsetLeft - tab.offsetWidth;

      const bottom = row.clientHeight - tab.offsetTop - tab.offsetHeight;

      pill.style.clipPath = `inset(${tab.offsetTop}px ${right}px ${bottom}px ${tab.offsetLeft}px round 999px)`;
    };

    if (row.dataset.pill === "ready") {
      clipToSelected();
    } else {
      // the first placement jumps straight there; only later moves slide
      pill.style.transition = "none";

      clipToSelected();

      void pill.offsetWidth;

      pill.style.transition = "";

      row.dataset.pill = "ready";
    }

    const observer = new ResizeObserver(clipToSelected);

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
              TAB,
              "text-stone-700 transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.97]",
              // until the pill below is placed, the tab carries the dark itself; only the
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

      {/* the pill: the same row in dark, clipped to the selected tab */}
      <div
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-0 flex flex-wrap gap-1 rounded-[20px] bg-neutral-900 p-1 text-white transition-[clip-path] duration-300 ease-in-out-strong group-data-[pill=ready]/tabs:visible motion-reduce:transition-none"
      >
        {options.map((option) => {
          return (
            <span key={option} className={TAB}>
              {option}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Both rows share it, so the dark copy lines up with the real tabs to the pixel. */
const TAB =
  "inline-flex h-8 items-center justify-center rounded-full px-3.5 text-[13px] font-medium";
