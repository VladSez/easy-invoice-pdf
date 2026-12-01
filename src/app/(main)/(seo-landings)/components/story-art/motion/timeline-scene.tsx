"use client";

import { createContext, useContext, useState } from "react";

import { cn } from "@/lib/utils";

import { REPLAY_IN_PANEL_CORNER, ReplayButton } from "./replay-button";
import { typedText, typingDurationMs } from "./scene-timing";
import { useSceneClock } from "./use-scene-clock";

type TimelineSceneProps = TimelineSceneBaseProps &
  (
    | {
        /** How long the scene plays, once, before it rests with a replay button. */
        durationMs: number;
        isStill?: false;
      }
    | {
        /** Drawn at its finished state with no clock: every piece has already changed. */
        isStill: true;
        durationMs?: never;
      }
  );

interface TimelineSceneBaseProps {
  children: React.ReactNode;
  className?: string;
  /** For a drawing, which screen readers should skip. */
  isDecorative?: boolean;
}

/**
 * A scene told on one clock: the server draws the scene, and the `Timed*` pieces inside
 * it change at their moment on the clock (a label swapped, a value typed, a row shown, a
 * line struck through). The pieces are client leaves; everything around them stays a
 * server component, and the strings they show are worked out on the server, from the
 * PDF's own catalog and formatters.
 *
 * The clock runs once while the scene is on screen, holds under the pointer, and ends on
 * the finished state with a replay button. A still scene skips the clock and is drawn
 * finished, as is every scene under Reduced Motion.
 */
export function TimelineScene({
  durationMs = 0,
  isStill = false,
  children,
  className,
  isDecorative = false,
}: TimelineSceneProps) {
  const [isHovered, setIsHovered] = useState(false);

  const { ref, phase, elapsedMs, isReducedMotion, restart } = useSceneClock({
    durationMs,
    isHeld: isStill || isHovered,
  });

  // the end of the clock stands for "after everything", where Reduced Motion and a still
  // scene land, so a piece timed at the very end still shows
  const now = isStill || elapsedMs >= durationMs ? Infinity : elapsedMs;

  const canReplay = !isStill && !isReducedMotion && elapsedMs >= durationMs;

  return (
    <TimelineContext.Provider value={now}>
      <div
        ref={ref}
        data-scene={phase}
        className={className}
        aria-hidden={isDecorative ? true : undefined}
        onPointerEnter={() => {
          setIsHovered(true);
        }}
        onPointerLeave={() => {
          setIsHovered(false);
        }}
      >
        {children}
        {isStill ? null : (
          <ReplayButton
            isShown={canReplay}
            onReplay={restart}
            className={REPLAY_IN_PANEL_CORNER}
            isDecorative={isDecorative}
          />
        )}
      </div>
    </TimelineContext.Provider>
  );
}

interface TimedSwapProps {
  /** When the text changes, on the scene's clock. */
  atMs: number;
  from: string;
  to: string;
  /** Lights the new text for a moment after it arrives. */
  isLitOnChange?: boolean;
  className?: string;
}

/** Text that changes to `to` at its moment, with a short crossfade, lit as it lands. */
export function TimedSwap({
  atMs,
  from,
  to,
  isLitOnChange = false,
  className,
}: TimedSwapProps) {
  const now = useTimeline();

  const isChanged = now >= atMs;

  const isLit = isLitOnChange && isChanged && now < atMs + LIT_MS;

  return (
    <span
      // a new key per side, so the incoming text fades in rather than popping
      key={isChanged ? "to" : "from"}
      className={cn(
        "rounded-sm transition-colors duration-300 ease-out-strong",
        isLit ? "bg-yellow-200" : "bg-yellow-200/0",
        // a still scene mounts already changed, with nothing to fade in from
        isChanged && now !== Infinity
          ? "duration-300 animate-in fade-in motion-reduce:animate-none"
          : null,
        className,
      )}
    >
      {isChanged ? to : from}
    </span>
  );
}

interface TimedTypingProps {
  /** When typing starts. */
  atMs: number;
  text: string;
  msPerChar?: number;
  /** Draws a caret while typing. */
  hasCaret?: boolean;
}

/** Text typed in from its moment on, a character at a time. */
export function TimedTyping({
  atMs,
  text,
  msPerChar = TYPING_MS_PER_CHAR,
  hasCaret = false,
}: TimedTypingProps) {
  const now = useTimeline();

  const typed =
    now === Infinity
      ? text
      : typedText({ text, startMs: atMs, msPerChar, elapsedMs: now });

  const isTyping =
    hasCaret &&
    now >= atMs &&
    now < atMs + typingDurationMs({ text, msPerChar }) + 200;

  return (
    <>
      {typed || NBSP}
      {isTyping ? (
        <span className="ml-px animate-caret-blink text-slate-900">|</span>
      ) : null}
    </>
  );
}

interface TimedShowProps {
  /** When the children appear. */
  atMs: number;
  children: React.ReactNode;
  className?: string;
  /** `rise` lifts in, `pop` scales in from a little smaller. */
  variant?: "rise" | "pop";
}

/**
 * Children that appear at their moment. They hold their space before then, so nothing
 * around them moves.
 */
export function TimedShow({
  atMs,
  children,
  className,
  variant = "rise",
}: TimedShowProps) {
  const isShown = useTimeline() >= atMs;

  return (
    <span
      className={cn(
        "inline-block transition-[opacity,transform] duration-300 ease-out-strong motion-reduce:transition-none",
        isShown
          ? "translate-y-0 scale-100 opacity-100"
          : variant === "pop"
            ? "scale-75 opacity-0"
            : "translate-y-2 opacity-0",
        className,
      )}
    >
      {children}
    </span>
  );
}

interface TimedStrikeProps {
  /** When the line is struck through. */
  atMs: number;
  children: React.ReactNode;
  className?: string;
}

/** Text struck through and greyed at its moment, for a step that no longer applies. */
export function TimedStrike({ atMs, children, className }: TimedStrikeProps) {
  const isStruck = useTimeline() >= atMs;

  return (
    <span
      className={cn(
        "transition-colors duration-300",
        isStruck ? "text-neutral-400 line-through" : null,
        className,
      )}
    >
      {children}
    </span>
  );
}

interface TimedMarkProps {
  /** When the mark is drawn. */
  atMs: number;
  children: React.ReactNode;
  /** The highlight's Tailwind background, e.g. `bg-orange-200`. */
  markClassName: string;
}

/** A highlighter mark that sweeps onto its text at its moment. */
export function TimedMark({ atMs, children, markClassName }: TimedMarkProps) {
  const isMarked = useTimeline() >= atMs;

  return (
    <span className="relative inline-block">
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-[-2px] inset-y-[8%] origin-left rounded-sm transition-transform duration-300 ease-out-strong motion-reduce:transition-none",
          markClassName,
          isMarked ? "scale-x-100" : "scale-x-0",
        )}
      />
      <span className="relative">{children}</span>
    </span>
  );
}

interface TimedGapProps {
  /** When the gap closes, joining the words on either side. */
  closeAtMs: number;
}

/** The space between two words, which closes at its moment, joining them into one. */
export function TimedGap({ closeAtMs }: TimedGapProps) {
  const isClosed = useTimeline() >= closeAtMs;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block transition-[width] duration-500 ease-out-strong motion-reduce:transition-none",
        isClosed ? "w-0" : "w-[0.4em]",
      )}
    />
  );
}

function useTimeline() {
  const now = useContext(TimelineContext);

  if (now === null) {
    throw new Error("[useTimeline] must be used inside <TimelineScene>");
  }

  return now;
}

const TimelineContext = createContext<number | null>(null);

const NBSP = String.fromCodePoint(0x00_a0);

const TYPING_MS_PER_CHAR = 60;

/** How long a swapped value stays lit after it lands. */
const LIT_MS = 900;
