"use client";

import { RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";

interface ReplayButtonProps {
  /** Shown once the scene has played through, or a reader has taken over. */
  isShown: boolean;
  onReplay: () => void;
  /** Where it sits in the scene, e.g. `absolute right-2 top-2`. */
  className?: string;
  /**
   * Inside a scene hidden from screen readers (the heroes): pointer only, never in the
   * tab order, so nothing focusable sits under `aria-hidden`.
   */
  isDecorative?: boolean;
}

/**
 * The small round button that plays a finished scene again. Scenes play once and rest on
 * their last frame instead of looping, so this is how a reader sees one twice.
 *
 * Hidden, it stays in the layout (so nothing shifts when it appears) but is out of the
 * tab order and the accessibility tree.
 */
export function ReplayButton({
  isShown,
  onReplay,
  className,
  isDecorative = false,
}: ReplayButtonProps) {
  return (
    <button
      type="button"
      aria-label="Replay"
      title="Replay"
      tabIndex={isShown && !isDecorative ? 0 : -1}
      aria-hidden={!isShown}
      onClick={onReplay}
      className={cn(
        "z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-stone-600 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08),0_1px_2px_rgba(0,0,0,.06)] transition-[opacity,transform,color] duration-200 ease-out-strong active:scale-[0.94] motion-reduce:transition-none [@media(hover:hover)]:hover:text-stone-900",
        isShown ? "opacity-100" : "pointer-events-none scale-90 opacity-0",
        className,
      )}
    >
      <RotateCcw className="size-3.5" strokeWidth={2.2} />
    </button>
  );
}
