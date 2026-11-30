"use client";

import { createContext, useContext, useState } from "react";

import { cn } from "@/lib/utils";

import { MockField } from "../shared";
import { ReplayButton } from "./replay-button";
import { typingFrame, typingSchedule } from "./scene-timing";
import { useSceneClock } from "./use-scene-clock";

interface TypedSellerSceneProps {
  /** The seller's details, as they read once typed. */
  seller: Record<SellerField, string>;
  /** The scene's form and PDF, which read the typed text through the components below. */
  children: React.ReactNode;
  className?: string;
}

/**
 * The default hero scene, acted out: the seller's name, address and email are typed into
 * the form one after another, and each lands on the PDF beside it as it is typed, its
 * cell lit for as long as it changes. The point it makes is the one the page is about:
 * the PDF follows the form live, with nothing to sign in to first.
 *
 * Plays once when it comes on screen and rests on the filled-in form, with a replay
 * button; it holds still under the pointer, so it can be read. Reduced Motion gets the
 * filled-in form.
 */
export function TypedSellerScene({
  seller,
  children,
  className,
}: TypedSellerSceneProps) {
  const [isHovered, setIsHovered] = useState(false);

  const schedule = typingSchedule({
    texts: SELLER_FIELDS.map((field) => {
      return seller[field];
    }),
    firstStartMs: FIRST_START_MS,
    msPerChar: MS_PER_CHAR,
    gapMs: GAP_MS,
  });

  // done once the last field's focus has left
  const durationMs = (schedule.at(-1)?.endMs ?? 0) + FOCUS_TRAIL_MS;

  const { ref, elapsedMs, isReducedMotion, restart } = useSceneClock({
    durationMs,
    isHeld: isHovered,
  });

  const isFinished = !isReducedMotion && elapsedMs >= durationMs;

  const typed = Object.fromEntries(
    SELLER_FIELDS.map((field, index) => {
      const { startMs, endMs } = schedule[index];

      const frame = typingFrame({
        text: seller[field],
        startMs,
        msPerChar: MS_PER_CHAR,
        elapsedMs,
      });

      return [
        field,
        {
          text: frame.text,
          isKeying: frame.isKeying,
          // a little before the first character and after the last, as a person's
          // focus arrives before they type and leaves after
          isActive:
            elapsedMs >= startMs - FOCUS_LEAD_MS &&
            elapsedMs < endMs + FOCUS_TRAIL_MS,
        },
      ];
    }),
  ) as Record<SellerField, TypedValue>;

  return (
    <TypedSellerContext.Provider value={typed}>
      <div
        ref={ref}
        className={cn("relative", className)}
        onPointerEnter={() => {
          setIsHovered(true);
        }}
        onPointerLeave={() => {
          setIsHovered(false);
        }}
      >
        {children}
        <ReplayButton
          isShown={isFinished}
          onReplay={restart}
          className="absolute bottom-3 right-3"
          isDecorative
        />
      </div>
    </TypedSellerContext.Provider>
  );
}

interface TypedSellerFieldProps {
  field: SellerField;
  label: string;
}

/** One of the form's seller fields, being typed into. */
export function TypedSellerField({ field, label }: TypedSellerFieldProps) {
  const { text, isActive, isKeying } = useTypedValue(field);

  return (
    <MockField
      label={label}
      isFocused={isActive}
      value={
        // the non-breaking space keeps an empty field as tall as a filled one
        <span className="min-w-0 truncate">
          {text || NBSP}
          {isActive ? (
            // solid while keys go in, as an editor holds it, blinking in the pauses
            <span
              className={cn(
                "ml-px text-slate-900",
                isKeying ? null : "animate-caret-blink",
              )}
            >
              |
            </span>
          ) : null}
        </span>
      }
    />
  );
}

/** The same field on the PDF, lit while it changes. */
export function TypedSellerText({ field }: { field: SellerField }) {
  const { text, isActive } = useTypedValue(field);

  return (
    <span
      className={cn(
        "rounded-sm transition-colors duration-500 ease-out-strong",
        isActive ? "bg-yellow-200" : "bg-yellow-200/0",
      )}
    >
      {text || NBSP}
    </span>
  );
}

function useTypedValue(field: SellerField) {
  const context = useContext(TypedSellerContext);

  if (!context) {
    throw new Error("[useTypedValue] must be used inside <TypedSellerScene>");
  }

  return context[field];
}

const SELLER_FIELDS = ["name", "address", "email"] as const;

type SellerField = (typeof SELLER_FIELDS)[number];

interface TypedValue {
  /** What has been typed so far. */
  text: string;
  /** Whether keys are going in, which holds the caret solid. */
  isKeying: boolean;
  /** Whether the field has focus, typing or about to. */
  isActive: boolean;
}

const TypedSellerContext = createContext<Record<
  SellerField,
  TypedValue
> | null>(null);

const NBSP = String.fromCodePoint(0x00_a0);

/** A beat after the scene comes into view, so the first character is seen landing. */
const FIRST_START_MS = 200;

const MS_PER_CHAR = 55;

const GAP_MS = 400;

const FOCUS_LEAD_MS = 200;

const FOCUS_TRAIL_MS = 250;
