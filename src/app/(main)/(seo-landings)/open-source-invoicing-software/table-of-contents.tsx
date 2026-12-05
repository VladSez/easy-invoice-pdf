"use client";

import { useCallback, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

export interface TableOfContentsEntry {
  /** The id of the heading or section the entry jumps to. */
  id: string;
  label: string;
  /** A tool under "The tools", drawn indented. */
  nested: boolean;
}

interface TableOfContentsProps {
  entries: readonly TableOfContentsEntry[];
}

/**
 * The contents list, sticky beside the article on wide screens and hidden below them. In a
 * window too short for the whole list it scrolls on its own, so the last entries stay reachable.
 *
 * The entry for the section being read is marked as you scroll: the last section whose
 * top has passed {@link ACTIVE_OFFSET_PX} below the top of the window. A tool's entry also
 * keeps "The tools" marked, so the reader sees both where they are and in which part.
 */
export function TableOfContents({ entries }: TableOfContentsProps) {
  const getActiveId = useCallback(() => {
    return findActiveId(entries);
  }, [entries]);
  const activeId = useSyncExternalStore(
    subscribeToScroll,
    getActiveId,
    getServerActiveId,
  );

  const activeIndex = entries.findIndex((entry) => {
    return entry.id === activeId;
  });
  // the top-level entry the active one sits under (itself, if it is top-level)
  const activeParentId =
    activeIndex === -1
      ? null
      : entries.slice(0, activeIndex + 1).findLast((entry) => {
          return !entry.nested;
        })?.id;

  return (
    <nav
      aria-label="On this page"
      className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain"
    >
      <p className="text-xs font-bold uppercase tracking-[0.06em] text-neutral-500">
        On this page
      </p>
      <ol className="mt-3 flex flex-col gap-0.5 border-l border-neutral-200 text-sm">
        {entries.map((entry) => {
          const isActive = entry.id === activeId;
          const isActiveParent = !isActive && entry.id === activeParentId;

          return (
            <li key={entry.id}>
              <a
                href={`#${entry.id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "-ml-px block rounded-r-md border-l py-1 pl-3 pr-2 transition-colors",
                  entry.nested && "pl-6 text-[13px]",
                  isActive
                    ? "border-neutral-900 bg-neutral-100 font-medium text-neutral-950"
                    : "border-transparent text-neutral-600 hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-900",
                  isActiveParent && "text-neutral-950",
                )}
              >
                {entry.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The last entry whose section's top has scrolled past the offset, or none above the first. */
function findActiveId(entries: readonly TableOfContentsEntry[]) {
  let current: string | null = null;

  for (const entry of entries) {
    const element = document.querySelector(`#${CSS.escape(entry.id)}`);

    if (element && element.getBoundingClientRect().top <= ACTIVE_OFFSET_PX) {
      current = entry.id;
    }
  }

  return current;
}

/** Re-reads the active entry once per frame while the page scrolls or resizes. */
function subscribeToScroll(onChange: () => void) {
  let frame = 0;

  function schedule() {
    if (frame === 0) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        onChange();
      });
    }
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    cancelAnimationFrame(frame);
  };
}

/** Nothing is marked in the server render; the browser marks the entry on hydration. */
function getServerActiveId() {
  return null;
}

/** How far below the top of the window a section's top must pass to count as being read: the sticky header plus some air. */
const ACTIVE_OFFSET_PX = 120;
