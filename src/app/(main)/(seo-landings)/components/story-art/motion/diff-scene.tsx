"use client";

import { createContext, useContext } from "react";

import { cn } from "@/lib/utils";

import { useSceneClock } from "./use-scene-clock";

interface DiffSceneProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * A diff that applies itself once it is on screen, beside the output it changes: the old
 * line is struck out, the new one slides in under it, and then the result (a heading on
 * the drawn PDF) changes to match. Plays once; Reduced Motion starts on the applied diff.
 */
export function DiffScene({ children, className }: DiffSceneProps) {
  const {
    ref,
    phase: scenePhase,
    elapsedMs,
  } = useSceneClock({
    durationMs: APPLIED_AT_MS,
  });

  const phase: DiffPhase =
    elapsedMs >= APPLIED_AT_MS
      ? "applied"
      : elapsedMs >= STRUCK_AT_MS
        ? "struck"
        : "before";

  return (
    <DiffPhaseContext.Provider value={phase}>
      {/* a drawing, like every story-art scene */}
      <div
        ref={ref}
        data-scene={scenePhase}
        className={className}
        aria-hidden="true"
      >
        {children}
      </div>
    </DiffPhaseContext.Provider>
  );
}

interface DiffSceneLineProps {
  children: React.ReactNode;
  /** Tints the line red or green; a context line stays plain. */
  kind?: "added" | "removed";
}

/** One line of the diff, in the state the scene has reached. */
export function DiffSceneLine({ children, kind }: DiffSceneLineProps) {
  const phase = useDiffPhase();

  const isStruck = kind === "removed" && phase !== "before";

  const isAdded = kind === "added";

  return (
    <span
      className={cn(
        "block px-3.5 transition-[background-color,color,opacity,transform] duration-300 ease-out-strong",
        isStruck
          ? "bg-red-50 text-red-800 line-through decoration-red-800/40"
          : isAdded
            ? "bg-emerald-50 text-emerald-800"
            : "text-neutral-600",
        // the new line keeps its height before it lands, so the card doesn't grow
        isAdded && phase !== "applied" ? "-translate-x-2 opacity-0" : null,
      )}
    >
      {children}
    </span>
  );
}

interface DiffSceneResultProps {
  /** What the PDF prints before the change. */
  before: string;
  /** What it prints once the diff is in. */
  after: string;
  className?: string;
}

/** A table heading on the drawn PDF that changes when the diff lands, lit as it does. */
export function DiffSceneResult({
  before,
  after,
  className,
}: DiffSceneResultProps) {
  const isApplied = useDiffPhase() === "applied";

  return (
    <th
      className={cn(
        className,
        "transition-colors duration-500 ease-out-strong",
        isApplied ? "bg-emerald-100" : "bg-emerald-100/0",
      )}
    >
      {isApplied ? after : before}
    </th>
  );
}

function useDiffPhase() {
  const phase = useContext(DiffPhaseContext);

  if (!phase) {
    throw new Error("[useDiffPhase] must be used inside <DiffScene>");
  }

  return phase;
}

type DiffPhase = "before" | "struck" | "applied";

const DiffPhaseContext = createContext<DiffPhase | null>(null);

/** After the drawing has landed, so the strike is seen happening. */
const STRUCK_AT_MS = 500;

const APPLIED_AT_MS = 900;
