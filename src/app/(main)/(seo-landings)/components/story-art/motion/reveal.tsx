"use client";

import { useInView } from "react-intersection-observer";

import { usePrefersReducedMotion } from "@/hooks/use-media-query";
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
 * Fades and lifts its children in the first time they scroll into view.
 *
 * It names itself `group/reveal` and says `data-reveal="pending"` until then, so a
 * drawing inside can hold a detail back until the block arrives (the focus ring of the
 * field a step is about, in `MockField`). Reduced Motion shows it in place at once, and
 * so does a page without JavaScript, through the `<noscript>` rule in the story landing.
 */
export function Reveal({
  children,
  delayMs = 0,
  variant,
  className,
}: RevealProps) {
  const { ref, inView } = useInView({ threshold: 0.3, triggerOnce: true });

  // decided here rather than with `motion-reduce:` classes, which lose to the
  // `data-[reveal=pending]:` ones on specificity and would leave the block hidden
  const isReducedMotion = usePrefersReducedMotion();

  return (
    <div
      ref={ref}
      data-reveal={inView || isReducedMotion ? "shown" : "pending"}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        "group/reveal transition-[opacity,transform] ease-out-strong data-[reveal=pending]:opacity-0 motion-reduce:transition-none",
        variant === "text"
          ? "duration-300 data-[reveal=pending]:translate-y-4"
          : "duration-500 data-[reveal=pending]:translate-y-6 data-[reveal=pending]:scale-[0.98]",
        className,
      )}
    >
      {children}
    </div>
  );
}
