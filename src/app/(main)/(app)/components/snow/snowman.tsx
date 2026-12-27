"use client";

import { useEffect, useRef, useState } from "react";

import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { Pixels } from "./pixels";
import { subscribeToCheers } from "./snowman-cheer";
import { SnowmanMove } from "./snowman-move";
import type { SnowmanMoveName } from "./snowman-moves";
import {
  COLUMNS,
  EYES,
  HEAD,
  LEFT_ARM,
  PRESENT,
  PRESENT_LEFT,
  PRESENT_TOP,
  RAISED_FOREARM,
  RIGHT_FOREARM,
  RIGHT_SHOULDER,
  ROWS,
  SANTA_HAT,
  SCARF_END,
  TORSO,
} from "./snowman-pixels";
import { getIsPresentOpened, rememberPresentOpened } from "./snowman-present";
import { useSnow } from "./use-snow";

/**
 * A pixel-art snowman that keeps the snow company: it jumps up out of the snow when the page
 * loads or the snow is turned on, and melts when the snow is turned off. It brings one
 * present a winter: the first click unwraps a card with a holiday greeting, the next one puts
 * the card away, and each click after that has it do another one of its moves.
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
  onMelted: () => void;
}

function SnowmanButton({ className, isMelting, onMelted }: SnowmanButtonProps) {
  const [present, setPresent] = useState<PresentState>(() => {
    return getIsPresentOpened() ? "gone" : "wrapped";
  });
  const [greeting] = useState(() => {
    return getHolidayGreeting(new Date());
  });
  /** What it does instead of its routine, `null` during the routine. */
  const [currentMove, setCurrentMove] = useState<SnowmanMoveName | null>(
    "rebuild",
  );
  /** The last move it did on its own or for a click, so that the next one is different. */
  const previousMoveRef = useRef<SnowmanMoveName | null>(null);
  const move = isMelting ? "melt" : currentMove;
  const isCardUp = present === "unwrapped" && !move;

  useEffect(() => {
    // not at the click already: a download or the melting can still get in before the card
    if (isCardUp) rememberPresentOpened();
  }, [isCardUp]);

  useEffect(() => {
    return subscribeToCheers(() => {
      // it needs its hand for the invoice
      setPresent((current) => {
        return current === "unwrapped" ? "gone" : current;
      });
      setCurrentMove("cheer");
    });
  }, []);

  const startNextMove = (moves: readonly SnowmanMoveName[]) => {
    const nextMove = getNextMove({ moves, previous: previousMoveRef.current });

    previousMoveRef.current = nextMove;
    setCurrentMove(nextMove);
  };

  const handleClick = () => {
    if (present === "wrapped") {
      setPresent("unwrapped");
      setCurrentMove("unwrap");
      trackEvent({
        event: "snowman_clicked",
        data: { greeting: greeting.join(" ") },
      });
    } else if (present === "gone") {
      startNextMove(getPlayMoves(new Date()));
    } else if (currentMove === "unwrap") {
      // an impatient second click brings up the card, rather than putting it away unseen
      setCurrentMove(null);
    } else {
      setPresent("gone");
    }
  };

  const handleRoutineEnd = () => {
    // its hand is taken
    if (present === "unwrapped") return;

    startNextMove(
      present === "wrapped" ? PRESENT_IDLE_MOVES : getPlayMoves(new Date()),
    );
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
        aria-label={LABELS[present]}
        data-testid="snowman"
        // the button itself walks, so its focus ring goes along
        className="block animate-snowman-walk rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      >
        <SnowmanDrawing
          present={present}
          greeting={greeting}
          move={move}
          onRoutineEnd={handleRoutineEnd}
          onMoveEnd={handleMoveEnd}
        />
      </button>
      <span role="status" className="sr-only">
        {present === "unwrapped" ? greeting.join(" ") : ""}
      </span>
    </div>
  );
}

interface SnowmanDrawingProps {
  present: PresentState;
  /** The lines on the card. */
  greeting: readonly string[];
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
  present,
  greeting,
  move,
  onRoutineEnd,
  onMoveEnd,
}: SnowmanDrawingProps) {
  const hasPresent = present === "wrapped";
  const hasCard = present === "unwrapped" && !move;
  const clickLeft = present === "gone" ? -2 : PRESENT_LEFT;
  // as far as the present runs
  const clickRight = move === "runaway" ? 31 : 15;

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
      // the arms, the present, the hat and the card reach outside the drawing's box
      className="animate-snowman-hop overflow-visible"
    >
      {/* Catches the clicks between the arms and the body, and on the present during a move */}
      <rect
        x={clickLeft}
        y={0}
        width={clickRight - clickLeft}
        height={ROWS}
        fill="transparent"
      />
      {move ? (
        <SnowmanMove
          key={move}
          name={move}
          hasPresent={hasPresent}
          onEnd={onMoveEnd}
        />
      ) : null}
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
        {hasPresent ? (
          <g data-testid="snowman-present">
            <Pixels rows={PRESENT} top={PRESENT_TOP} left={PRESENT_LEFT} />
          </g>
        ) : null}
        {hasCard ? (
          <>
            <Card lines={greeting} />
            <Pixels rows={RAISED_FOREARM} top={7} left={13} />
          </>
        ) : null}
        <g className={cn("animate-snowman-wave", hasCard ? "invisible" : "")}>
          <Pixels rows={RIGHT_FOREARM} top={10} left={13} />
        </g>
      </g>
    </svg>
  );
}

/** A greeting card with a Christmas tree, held out in the raised right hand. */
function Card({ lines }: { lines: readonly string[] }) {
  return (
    <g data-testid="snowman-card">
      <rect
        x={CARD_LEFT}
        y={CARD_TOP}
        width={CARD_WIDTH}
        height={CARD_HEIGHT}
        className="fill-red-600"
      />
      <rect
        x={CARD_LEFT + 1}
        y={CARD_TOP + 1}
        width={CARD_WIDTH - 2}
        height={CARD_HEIGHT - 2}
        className="fill-white"
      />
      <Pixels rows={CARD_TREE} top={CARD_TOP + 5} left={CARD_LEFT + 3} />
      {lines.map((line, index) => {
        return (
          <text
            key={line}
            x={CARD_LEFT + 12}
            y={
              CARD_TOP +
              CARD_HEIGHT / 2 +
              (index - (lines.length - 1) / 2) * CARD_LINE_HEIGHT
            }
            dominantBaseline="central"
            fontSize={12 / PIXEL_SIZE}
            className="select-none fill-red-700 font-bold"
          >
            {line}
          </text>
        );
      })}
    </g>
  );
}

/** The lines on the card. The snow lasts through January, when it is too late for Christmas. */
function getHolidayGreeting(date: Date) {
  return date.getMonth() === 0
    ? ["Happy", "New Year!"]
    : ["Merry Christmas", "and Happy", "New Year!"];
}

/** The rocket goes up from December 31 to January 6, when the Christmas tree comes down too. */
function getPlayMoves(date: Date) {
  const isNewYear =
    date.getMonth() === 11 ? date.getDate() === 31 : date.getDate() <= 6;

  return isNewYear ? NEW_YEAR_PLAY_MOVES : PLAY_MOVES;
}

interface NextMoveOptions {
  moves: readonly SnowmanMoveName[];
  /** The move before this one, which need not be one of `moves`. */
  previous: SnowmanMoveName | null;
}

/** The one after `previous`, or the first. */
function getNextMove({ moves, previous }: NextMoveOptions) {
  const nextIndex = previous ? moves.indexOf(previous) + 1 : 0;

  return moves[nextIndex % moves.length] ?? null;
}

/** `unwrapped` while it holds up the card that was inside, `gone` once that is put away. */
type PresentState = "wrapped" | "unwrapped" | "gone";

const LABELS: Record<PresentState, string> = {
  wrapped: "Snowman with a present",
  unwrapped: "Snowman with a holiday card",
  gone: "Snowman",
};

/** CSS pixels per pixel of the drawing. */
const PIXEL_SIZE = 2.5;

/** What it does after a round of its routine while its present is waiting, taking turns. */
const PRESENT_IDLE_MOVES: SnowmanMoveName[] = ["peek", "runaway"];

/** What it does once the present is gone, when clicked and between rounds, taking turns. */
const PLAY_MOVES: SnowmanMoveName[] = [
  // the tiny snowman was in the present
  "friend",
  "cocoa",
  "rabbit",
  "snowball",
  "penguin",
  "lights",
  "snowball-fight",
  "snowflake",
  "skate",
  "melt-and-rebuild",
];

const NEW_YEAR_PLAY_MOVES: SnowmanMoveName[] = ["rocket", ...PLAY_MOVES];

/**
 * The card's measurements, in pixels of the drawing. It starts at the raised hand, and stays
 * above the text under the header buttons when the snowman has walked to the right.
 */
const CARD_LEFT = 15;
const CARD_WIDTH = 56;
const CARD_HEIGHT = 21;
const CARD_TOP = -14;
const CARD_LINE_HEIGHT = 5.5;

const CARD_TREE = [
  "...o...",
  "...g...",
  "..ggg..",
  "..grg..",
  ".ggggg.",
  ".gyggg.",
  "ggggggg",
  "ggrggyg",
  "...t...",
  "...t...",
];
