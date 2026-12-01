"use client";

import { RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";

interface ReplayButtonProps {
  /** Shown once the scene has played through, or a reader has taken over. */
  isShown: boolean;
  onReplay: () => void;
  /** Where it sits: a step's goes in its panel's corner, `REPLAY_IN_PANEL_CORNER`. */
  className?: string;
  /**
   * Inside a scene hidden from screen readers (the heroes): pointer only, never in the
   * tab order, so nothing focusable sits under `aria-hidden`.
   */
  isDecorative?: boolean;
}

/**
 * The quiet arrow that plays a finished scene again. Scenes play once and rest on their
 * last frame instead of looping, so this is how a reader sees one twice. Only the arrow
 * shows, in a mid grey that still passes 3:1 against the panel; a faint wash on hover
 * shows its 32px hit area.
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
        // nothing to replay without JavaScript, which draws the finished frame
        "z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-stone-500 transition-[opacity,transform,color,background-color] duration-150 ease-out-strong active:scale-[0.94] motion-reduce:transition-none [@media(hover:hover)]:hover:bg-black/5 [@media(hover:hover)]:hover:text-stone-900 [@media(scripting:none)]:hidden",
        isShown ? "opacity-100" : "pointer-events-none scale-90 opacity-0",
        className,
      )}
    >
      <RotateCcw className="size-[15px]" strokeWidth={2} />
    </button>
  );
}

/**
 * A step scene's replay button: the top-right corner of the grey panel the scene is drawn
 * in (`StoryStepArt`'s wrapper is the positioned box), clear of the drawing itself.
 */
export const REPLAY_IN_PANEL_CORNER = "absolute right-3 top-3";
