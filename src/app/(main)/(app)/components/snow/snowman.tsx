"use client";

import { useState } from "react";

import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { isChristmasTime } from "./is-christmas-time";
import { Pixels } from "./pixels";
import { useSnow } from "./use-snow";

/**
 * A pixel-art snowman that keeps the snow company, so it comes and goes with it. It wears a
 * Santa hat at Christmas time and a top hat after that. Clicked, it holds up a sign with a
 * holiday greeting until the next click.
 */
export function Snowman({ className }: { className?: string }) {
  const snow = useSnow();

  return snow === "on" ? <SnowmanButton className={className} /> : null;
}

function SnowmanButton({ className }: { className?: string }) {
  /** The lines on the sign it holds up, `null` while it holds none. */
  const [sign, setSign] = useState<string[] | null>(null);
  const [hasSantaHat] = useState(() => {
    return isChristmasTime(new Date());
  });

  const handleClick = () => {
    if (sign) {
      setSign(null);
      return;
    }

    const greeting = getHolidayGreeting(new Date());

    setSign(greeting);
    trackEvent({
      event: "snowman_clicked",
      data: { greeting: greeting.join(" ") },
    });
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Snowman"
        aria-pressed={sign !== null}
        data-testid="snowman"
        // the button itself walks, so its focus ring goes along
        className="block animate-snowman-walk rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      >
        <SnowmanDrawing sign={sign} hasSantaHat={hasSantaHat} />
      </button>
      <span role="status" className="sr-only">
        {sign?.join(" ")}
      </span>
    </div>
  );
}

/**
 * It blinks, and every 30 seconds goes through one routine: hop, look around, wave, walk to
 * the right, tip its hat, scarf in the wind, walk back (the `snowman-*` keyframes in
 * `tailwind.config.ts`). None of it needs a Reduced Motion fallback, as there is no snow then.
 */
function SnowmanDrawing({
  sign,
  hasSantaHat,
}: {
  sign: readonly string[] | null;
  hasSantaHat: boolean;
}) {
  return (
    <svg
      viewBox={`0 0 ${COLUMNS} ${ROWS}`}
      width={COLUMNS * PIXEL_SIZE}
      height={ROWS * PIXEL_SIZE}
      shapeRendering="crispEdges"
      aria-hidden="true"
      // the arms, the hat and the sign reach outside the drawing's box
      className="animate-snowman-hop overflow-visible"
    >
      {/* Catches the clicks between the arms and the body */}
      <rect x={-2} y={0} width={17} height={ROWS} fill="transparent" />
      <Pixels rows={BODY} top={3} />
      <g className="animate-snowman-scarf">
        <Pixels rows={SCARF_END} top={9} left={7} />
      </g>
      <g className="animate-snowman-look">
        <g className="animate-snowman-blink">
          <Pixels rows={EYES} top={5} left={4} />
        </g>
      </g>
      <g
        className="animate-snowman-hat"
        data-testid={hasSantaHat ? "santa-hat" : "top-hat"}
      >
        {hasSantaHat ? (
          <Pixels rows={SANTA_HAT} top={-1} left={-1} />
        ) : (
          <Pixels rows={TOP_HAT} />
        )}
      </g>
      <Pixels rows={LEFT_ARM} top={9} left={-2} />
      <Pixels rows={RIGHT_SHOULDER} top={9} left={12} />
      {sign ? (
        <>
          <Sign lines={sign} />
          <Pixels rows={RAISED_FOREARM} top={7} left={13} />
        </>
      ) : null}
      {/* Hidden rather than removed, which would restart its part of the routine */}
      <g className={cn("animate-snowman-wave", sign ? "invisible" : "")}>
        <Pixels rows={RIGHT_FOREARM} top={10} left={13} />
      </g>
    </svg>
  );
}

/** A wooden sign on a post in the raised right hand, the board reaching over the hat. */
function Sign({ lines }: { lines: readonly string[] }) {
  const height = lines.length * SIGN_LINE_HEIGHT + 3;
  const top = SIGN_BOTTOM - height;
  const left = SIGN_RIGHT - SIGN_WIDTH;

  return (
    <g data-testid="snowman-sign">
      <rect
        x={14}
        y={SIGN_BOTTOM}
        width={1}
        height={14}
        className="fill-amber-900"
      />
      <rect
        x={left}
        y={top}
        width={SIGN_WIDTH}
        height={height}
        className="fill-amber-900"
      />
      <rect
        x={left + 1}
        y={top + 1}
        width={SIGN_WIDTH - 2}
        height={height - 2}
        className="fill-amber-100"
      />
      {lines.map((line, index) => {
        return (
          <text
            key={line}
            x={left + SIGN_WIDTH / 2}
            y={top + 1.5 + (index + 0.5) * SIGN_LINE_HEIGHT}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11 / PIXEL_SIZE}
            className="select-none fill-amber-950 font-bold"
          >
            {line}
          </text>
        );
      })}
    </g>
  );
}

/** The lines on the sign. The snow lasts through January, when it is too late for Christmas. */
function getHolidayGreeting(date: Date) {
  return date.getMonth() === 0
    ? ["Happy New Year!"]
    : ["Merry Christmas &", "Happy New Year!"];
}

/** CSS pixels per pixel of the drawing. */
const PIXEL_SIZE = 3;

const COLUMNS = 12;

const ROWS = 15;

/** A Santa hat, its tip folded over so that the pompom hangs beside the head. */
const SANTA_HAT = [
  "......rrrr..",
  "....rrrrrrr.",
  ".ssrrdrrrrrr",
  "swwswwwwwwws",
  "swwssssssss.",
  ".ss.........",
];

const TOP_HAT = [
  "....kkkkk...",
  "....kkkkk...",
  "....rrrrr...",
  "..kkkkkkkkk.",
];

/** Its first row is the top of the head, seen only while the hat is off. */
const BODY = [
  "....sssss...",
  "...swwwwws..",
  "..swwwwwwws.",
  "..swwwooows.",
  "..swwwwwwws.",
  "..ggggggggg.",
  ".swwwwwwwwws",
  ".swwwkwwwwws",
  ".swwwwwwwwws",
  ".swwwkwwwwws",
  "..swwwwwwws.",
  "...sssssss..",
];

const EYES = ["k...k"];

const SCARF_END = ["gg", "gg"];

const LEFT_ARM = ["..t", ".t.", "t.."];

const RIGHT_SHOULDER = ["t"];

const RIGHT_FOREARM = ["t.", ".t"];

const RAISED_FOREARM = [".t", "t."];

/** The sign's measurements, in pixels of the drawing. Its bottom clears the lifted hat. */
const SIGN_WIDTH = 38;
const SIGN_RIGHT = 16;
const SIGN_BOTTOM = -4;
const SIGN_LINE_HEIGHT = 4;
