"use client";

import { useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

interface RevealProps {
  children: React.ReactNode;
  /** Waits this long after the block comes into view, to stagger blocks that arrive together. */
  delayMs?: number;
  /** How far the block rises: a little for text, more for a drawing. */
  variant: "text" | "art";
  className?: string;
}

/**
 * Fades and lifts its children in the moment they scroll into view.
 *
 * The server renders the block visible, so nothing waits on JavaScript: a page that is
 * slow to hydrate, or has no JavaScript, simply shows it. Just before the first paint
 * after hydration, a block still below the screen is set to `data-reveal="pending"`
 * (hidden), and it flips back as soon as any of it enters the viewport. A block already
 * on screen, or scrolled past, is left alone, so it never blinks out and back in.
 *
 * The attribute is set on the element directly rather than through state, so revealing
 * re-renders nothing. It names itself `group/reveal`, so a drawing inside can hold a
 * detail back until the block arrives (the focus ring of the field a step is about, in
 * `MockField`). Reduced Motion leaves every block as the server drew it.
 */
export function Reveal({
  children,
  delayMs = 0,
  variant,
  className,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;

    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      element.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }

    element.dataset.reveal = "pending";

    const observer = new IntersectionObserver(
      (entries) => {
        const isOnScreen = entries.some((entry) => {
          return entry.isIntersecting;
        });

        if (isOnScreen) {
          element.dataset.reveal = "shown";

          observer.disconnect();
        }
      },
      // the first pixel is enough: waiting for more of a tall drawing reads as lag
      { threshold: 0 },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        "group/reveal transition-[opacity,transform] ease-out-strong data-[reveal=pending]:opacity-0 motion-reduce:transition-none",
        variant === "text"
          ? "duration-[250ms] data-[reveal=pending]:translate-y-3"
          : "duration-[350ms] data-[reveal=pending]:translate-y-4 data-[reveal=pending]:scale-[0.98]",
        className,
      )}
    >
      {children}
    </div>
  );
}
