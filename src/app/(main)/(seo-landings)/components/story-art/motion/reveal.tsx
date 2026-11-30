"use client";

import { inView } from "motion";
import { animate } from "motion/mini";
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
 * Fades and lifts its children in as they scroll into view, using motion's `inView`
 * (one shared IntersectionObserver) and its WAAPI `animate`, so the fade runs on the
 * compositor and stays smooth while the page is busy (the story scenes tick while on
 * screen).
 *
 * The server renders the block visible, so nothing waits on JavaScript: a slow
 * hydration, or none, shows it as it is. Just before the first paint after hydration, a
 * block still below the screen is set to its hidden pose, and it plays in once it is a
 * little way into the viewport. A block already on screen, or scrolled past, is left
 * alone, so it never blinks. Reduced Motion leaves every block as the server drew it.
 *
 * `data-reveal` mirrors the state, and the block names itself `group/reveal`, so a
 * drawing inside can hold a detail back until it arrives (the focus ring of the field a
 * step is about, in `MockField`).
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

    const { y, scale } = POSES[variant];

    element.dataset.reveal = "pending";

    element.style.opacity = "0";

    element.style.transform = `translateY(${y}px) scale(${scale})`;

    const stop = inView(
      element,
      () => {
        element.dataset.reveal = "shown";

        animate(
          element,
          { opacity: [0, 1], transform: [element.style.transform, "none"] },
          {
            duration: POSES[variant].durationS,
            delay: delayMs / 1000,
            ease: EASE_OUT,
          },
        );

        stop();
      },
      // a sliver in, so the start of the fade is seen rather than happening off screen
      { amount: "some", margin: "0px 0px -40px 0px" },
    );

    return () => {
      stop();
    };
  }, [delayMs, variant]);

  return (
    <div ref={ref} className={cn("group/reveal", className)}>
      {children}
    </div>
  );
}

/** Where each kind of block starts, and how long it takes to settle. */
const POSES = {
  text: { y: 14, scale: 1, durationS: 0.4 },
  art: { y: 22, scale: 0.98, durationS: 0.55 },
} as const;

/** The site's strong ease-out (`ease-out-strong`): quick to start, slow to settle. */
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
