"use client";

import { useEffect, useRef, useState } from "react";

import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { Pixels } from "./pixels";
import { subscribeToCheers } from "./snowman-cheer";
import { SnowmanMove } from "./snowman-move";
import type { SnowmanMoveName } from "./snowman-moves";
import {
  EYES,
  HEAD,
  LEFT_ARM,
  RAISED_FOREARM,
  RIGHT_FOREARM,
  RIGHT_SHOULDER,
  ROWS,
  SANTA_HAT,
  SCARF_END,
  TORSO,
} from "./snowman-pixels";
import { useSnow } from "./use-snow";

/**
 * A pixel-art snowman that keeps the snow company: it melts when the snow is turned off, and
 * comes back up when it is turned on. Clicked, it holds up a sign with a holiday greeting
 * until the next click.
 */
export function Snowman({ className }: { className?: string }) {
  const snow = useSnow();
  const [previousSnow, setPreviousSnow] = useState(snow);
  const [isMelting, setIsMelting] = useState(false);
  /** How many times it was brought back. */
  const [rebuildCount, setRebuildCount] = useState(0);

  if (snow !== previousSnow) {
    setPreviousSnow(snow);
    setIsMelting(previousSnow === "on" && snow === "off");

    if (previousSnow === "off" && snow === "on") {
      setRebuildCount(rebuildCount + 1);
    }
  }

  if (snow !== "on" && !isMelting) return null;

  return (
    <SnowmanButton
      // brought back before it had melted, it starts over
      key={rebuildCount}
      className={className}
      isMelting={isMelting}
      isRebuilt={rebuildCount > 0}
      onMelted={() => {
        setIsMelting(false);
      }}
    />
  );
}

interface SnowmanButtonProps {
  className?: string;
  /** Whether it is on its way out, and takes no more clicks. */
  isMelting: boolean;
  /** Whether it comes up out of the snow, rather than being there with the page. */
  isRebuilt: boolean;
  onMelted: () => void;
}

function SnowmanButton({
  className,
  isMelting,
  isRebuilt,
  onMelted,
}: SnowmanButtonProps) {
  /** The lines on the sign it holds up, `null` while it holds none. */
  const [sign, setSign] = useState<string[] | null>(null);
  /** What it does instead of its routine, `null` during the routine. */
  const [currentMove, setCurrentMove] = useState<SnowmanMoveName | null>(
    isRebuilt ? "rebuild" : null,
  );
  const nextIdleMoveRef = useRef(0);
  const move = isMelting ? "melt" : currentMove;

  useEffect(() => {
    return subscribeToCheers(() => {
      setSign(null);
      setCurrentMove("cheer");
    });
  }, []);

  const handleClick = () => {
    if (sign) {
      setSign(null);
      return;
    }

    const greeting = getHolidayGreeting(new Date());

    setCurrentMove(null);
    setSign(greeting);
    trackEvent({
      event: "snowman_clicked",
      data: { greeting: greeting.join(" ") },
    });
  };

  const handleRoutineEnd = () => {
    // its hand is taken
    if (sign) return;

    setCurrentMove(IDLE_MOVES[nextIdleMoveRef.current] ?? null);
    nextIdleMoveRef.current = (nextIdleMoveRef.current + 1) % IDLE_MOVES.length;
  };

  const handleMoveEnd = () => {
    if (isMelting) {
      onMelted();
    } else {
      setCurrentMove(null);
    }
  };

  return (
    <div
      className={cn(
        className,
        // the routine waits for the move to end, and goes on where it stopped
        move ? "[&_*]:![animation-play-state:paused]" : "",
      )}
    >
      <button
        type="button"
        disabled={isMelting}
        onClick={handleClick}
        aria-label="Snowman"
        aria-pressed={sign !== null}
        data-testid="snowman"
        // the button itself walks, so its focus ring goes along
        className="block animate-snowman-walk rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      >
        <SnowmanDrawing
          sign={isMelting ? null : sign}
          move={move}
          onRoutineEnd={handleRoutineEnd}
          onMoveEnd={handleMoveEnd}
        />
      </button>
      <span role="status" className="sr-only">
        {sign?.join(" ")}
      </span>
    </div>
  );
}

interface SnowmanDrawingProps {
  sign: readonly string[] | null;
  move: SnowmanMoveName | null;
  /** Called each time the routine is through, before it starts over. */
  onRoutineEnd: () => void;
  onMoveEnd: () => void;
}

/**
 * It blinks, and every 30 seconds goes through one routine: hop, look around, wave, walk to
 * the right, tip its hat, scarf in the wind, walk back (the `snowman-*` keyframes in
 * `tailwind.config.ts`). After each round it does one of its moves (`snowman-moves.ts`).
 * None of it needs a Reduced Motion fallback, as there is no snow then.
 */
function SnowmanDrawing({
  sign,
  move,
  onRoutineEnd,
  onMoveEnd,
}: SnowmanDrawingProps) {
  return (
    <svg
      viewBox={`0 0 ${COLUMNS} ${ROWS}`}
      width={COLUMNS * PIXEL_SIZE}
      height={ROWS * PIXEL_SIZE}
      shapeRendering="crispEdges"
      aria-hidden="true"
      onAnimationIteration={(event) => {
        // the parts' animations bubble up to here too
        if (event.target === event.currentTarget) onRoutineEnd();
      }}
      // the arms, the hat and the sign reach outside the drawing's box
      className="animate-snowman-hop overflow-visible"
    >
      {/* Catches the clicks between the arms and the body */}
      <rect x={-2} y={0} width={17} height={ROWS} fill="transparent" />
      {move ? <SnowmanMove key={move} name={move} onEnd={onMoveEnd} /> : null}
      {/* Hidden rather than removed, which would restart the routine */}
      <g className={move ? "invisible" : ""}>
        <Pixels rows={HEAD} top={3} />
        <Pixels rows={TORSO} top={8} />
        <g className="animate-snowman-scarf">
          <Pixels rows={SCARF_END} top={9} left={7} />
        </g>
        <g className="animate-snowman-look">
          <g className="animate-snowman-blink">
            <Pixels rows={EYES} top={5} left={4} />
          </g>
        </g>
        <g className="animate-snowman-hat">
          <Pixels rows={SANTA_HAT} top={-1} left={-1} />
        </g>
        <Pixels rows={LEFT_ARM} top={9} left={-2} />
        <Pixels rows={RIGHT_SHOULDER} top={9} left={12} />
        {sign ? (
          <>
            <Sign lines={sign} />
            <Pixels rows={RAISED_FOREARM} top={7} left={13} />
          </>
        ) : null}
        <g className={cn("animate-snowman-wave", sign ? "invisible" : "")}>
          <Pixels rows={RIGHT_FOREARM} top={10} left={13} />
        </g>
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
const PIXEL_SIZE = 2.5;

const COLUMNS = 12;

/** What it does after a round of its routine, taking turns. */
const IDLE_MOVES: SnowmanMoveName[] = ["snowflake", "snowball"];

/** The sign's measurements, in pixels of the drawing. Its bottom clears the lifted hat. */
const SIGN_WIDTH = 46;
const SIGN_RIGHT = 19;
const SIGN_BOTTOM = -4;
const SIGN_LINE_HEIGHT = 5;
