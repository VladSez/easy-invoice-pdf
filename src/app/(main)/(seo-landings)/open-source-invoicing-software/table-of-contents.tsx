"use client";

import { ArrowUp, ChevronDown } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useRef,
  useSyncExternalStore,
} from "react";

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
  /** What sits under "Back to top" in the rail, such as the "Summarize with AI" links. */
  children?: ReactNode;
}

/**
 * The contents list in the right-hand rail, sticky beside the article on wide screens and
 * hidden below 1180px, where {@link MobileTableOfContents} takes over. In a
 * window too short for the whole list it scrolls on its own, so the last entries stay
 * reachable.
 *
 * The entry for the section being read is marked on the rail as you scroll; its text and
 * its stretch of the rail darken over 150ms. A tool's entry also keeps "The tools" dark,
 * so the reader sees both where they are and in which part.
 */
export function TableOfContents({ entries, children }: TableOfContentsProps) {
  const activeId = useActiveId(entries);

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
    <aside
      className={cn(
        "hidden text-[13.5px]",
        "min-[1180px]:sticky min-[1180px]:top-24 min-[1180px]:block min-[1180px]:max-h-[calc(100dvh-7rem)] min-[1180px]:self-start min-[1180px]:overflow-y-auto min-[1180px]:overscroll-contain min-[1180px]:pb-8 min-[1180px]:[scrollbar-width:none]",
      )}
    >
      <nav aria-labelledby="toc-heading">
        <p
          id="toc-heading"
          className="text-[12.5px] font-semibold text-neutral-500"
        >
          On this page
        </p>
        <ol className="mt-3 grid gap-px border-l border-neutral-200">
          {entries.map((entry) => {
            const isActive = entry.id === activeId;
            const isActiveParent = !isActive && entry.id === activeParentId;

            return (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "-ml-px block border-l py-1 pl-3.5 leading-[1.4] transition-[color,border-color] duration-150",
                    entry.nested && "pl-[26px] text-[13px]",
                    isActive
                      ? "border-neutral-900 font-medium text-neutral-950"
                      : "border-transparent text-neutral-500 hover:text-neutral-950",
                    isActiveParent && "text-neutral-900",
                  )}
                >
                  {entry.label}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      <BackToTop className="mt-5" />
      {children}
    </aside>
  );
}

/**
 * The contents list on phones and narrow windows: a card under the facts that opens on a
 * tap, with a chevron that turns over 200ms. Following a link closes it again, so the
 * section isn't pushed down by the open list.
 */
export function MobileTableOfContents({ entries }: MobileTableOfContentsProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={detailsRef}
      className="group mt-4 rounded-[14px] ring-1 ring-inset ring-neutral-200 min-[1180px]:hidden"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-[18px] py-3 text-[15px] font-semibold text-neutral-950 [&::-webkit-details-marker]:hidden">
        On this page
        <ChevronDown
          aria-hidden="true"
          className="size-4 text-neutral-500 transition-transform duration-200 group-open:-rotate-180"
          strokeWidth={2}
        />
      </summary>
      <ol className="px-[18px] pb-3 text-[15px]">
        {entries.map((entry) => {
          return (
            <li key={entry.id} className={cn(entry.nested && "pl-4")}>
              <a
                href={`#${entry.id}`}
                onClick={() => {
                  if (detailsRef.current) {
                    detailsRef.current.open = false;
                  }
                }}
                className="flex min-h-[38px] items-center py-1 leading-[1.35] text-neutral-700 hover:text-neutral-950"
              >
                {entry.label}
              </a>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/** "Back to top": the arrow lifts a little on a mouse hover. */
export function BackToTop({ className }: BackToTopProps) {
  return (
    <a
      href="#top"
      className={cn(
        "group inline-flex items-center gap-1.5 text-[13px] text-neutral-500 transition-colors duration-150 hover:text-neutral-950",
        className,
      )}
    >
      <ArrowUp
        aria-hidden="true"
        className="size-3.5 transition-transform duration-200 ease-out [@media(hover:hover)]:group-hover:-translate-y-0.5"
        strokeWidth={2}
      />
      Back to top
    </a>
  );
}

interface MobileTableOfContentsProps {
  entries: readonly TableOfContentsEntry[];
}

interface BackToTopProps {
  className?: string;
}

/** The id of the section being read, or `null` in the server render. */
function useActiveId(entries: readonly TableOfContentsEntry[]) {
  const getActiveId = useCallback(() => {
    return findActiveId(entries);
  }, [entries]);

  return useSyncExternalStore(
    subscribeToScroll,
    getActiveId,
    getServerActiveId,
  );
}

/**
 * The last entry whose section's top has passed a line {@link ACTIVE_LINE_PX} plus 15% of
 * the window below the top, or the first entry above that. At the very bottom of the page, where the last short sections
 * can never reach that line, it is the last section that shows on screen instead.
 */
function findActiveId(entries: readonly TableOfContentsEntry[]) {
  const line = ACTIVE_LINE_PX + window.innerHeight * 0.15;
  const atBottom =
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 4;
  // above the first section, the first entry is marked, so the rail always shows a place
  let current: string | null = entries[0]?.id ?? null;

  for (const entry of entries) {
    const element = document.querySelector(`#${CSS.escape(entry.id)}`);

    if (!element) {
      continue;
    }

    const { top } = element.getBoundingClientRect();

    if (top <= line || (atBottom && top < window.innerHeight)) {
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

/** The sticky header's bottom edge plus a little air, in pixels from the top of the window. */
const ACTIVE_LINE_PX = 96;
