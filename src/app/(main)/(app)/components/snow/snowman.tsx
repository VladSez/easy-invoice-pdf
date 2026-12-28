"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { Pixels } from "./pixels";
import { subscribeToCheers } from "./snowman-cheer";
import { getLastMove, rememberLastMove } from "./snowman-last-move";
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
import { getNextVisit, rememberVisit } from "./snowman-visits";
import { type Gaze, useGaze } from "./use-gaze";
import { useSnow } from "./use-snow";

/**
 * A pixel-art snowman that keeps the snow company: it comes when the page loads or the snow is
 * turned on, and leaves when the snow is turned off, another way each time. It brings one
 * present a winter: the first click unwraps a card with a holiday greeting, which it puts away
 * at the next click or after a while, and each click after that has it do another of its moves.
 */
export function Snowman({ className }: { className?: string }) {
  const snow = useSnow();
  const [previousSnow, setPreviousSnow] = useState(snow);
  const [isLeaving, setIsLeaving] = useState(false);
  /** How many times it was brought back. */
  const [returnCount, setReturnCount] = useState(0);

  if (snow !== previousSnow) {
    setPreviousSnow(snow);
    setIsLeaving(previousSnow === "on" && snow === "off");

    if (previousSnow === "off" && snow === "on") {
      setReturnCount(returnCount + 1);
    }
  }

  if (snow !== "on" && !isLeaving) return null;

  return (
    <SnowmanButton
      // brought back before it was gone, it starts over
      key={returnCount}
      className={className}
      isLeaving={isLeaving}
      onGone={() => {
        setIsLeaving(false);
      }}
    />
  );
}

interface SnowmanButtonProps {
  className?: string;
  /** Whether it is on its way out, and takes no more clicks. */
  isLeaving: boolean;
  onGone: () => void;
}

function SnowmanButton({ className, isLeaving, onGone }: SnowmanButtonProps) {
  const [present, setPresent] = useState<PresentState>(() => {
    return getIsPresentOpened() ? "gone" : "wrapped";
  });
  /** The lines on the card, written when the present is opened. */
  const [greeting, setGreeting] = useState<readonly string[]>([]);
  const [visit] = useState(getNextVisit);
  /** What it does instead of its routine, `null` during the routine. */
  const [currentMove, setCurrentMove] = useState<SnowmanMoveName | null>(
    visit.entrance,
  );
  /** Its last move that takes turns, for when the browser does not keep it. */
  const previousMoveRef = useRef<SnowmanMoveName | null>(null);
  /** How many moves it did on its own or for a click since its rocket went up. */
  const movesSinceRocketRef = useRef(Infinity);
  /** How many moves it did on its own or for a click since it came. */
  const [moveCount, setMoveCount] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const move = isLeaving ? visit.exit : currentMove;
  const isCardUp = present === "unwrapped" && !move;

  useEffect(() => {
    // not at the click already: a download or the snow going off can still get in before the card
    if (isCardUp) rememberPresentOpened();
  }, [isCardUp]);

  useEffect(() => {
    if (!isCardUp) return;

    const timeout = window.setTimeout(() => {
      setPresent("gone");
    }, CARD_DURATION);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [isCardUp]);

  useEffect(() => {
    rememberVisit(visit);
  }, [visit]);

  useEffect(() => {
    return subscribeToCheers(() => {
      // it needs its hand for the invoice
      setPresent((current) => {
        return current === "unwrapped" ? "gone" : current;
      });
      setCurrentMove("cheer");
    });
  }, []);

  const gaze = useGaze({
    ref: buttonRef,
    pixelSize: PIXEL_SIZE,
    onApproach: ({ eyesX }) => {
      // busy, or its hand is taken
      if (move || present === "unwrapped") return false;

      setCurrentMove(eyesX < 0 ? "greet-left" : "greet-right");
      return true;
    },
  });

  const startNextMove = (moves: NextMoveOptions["moves"]) => {
    const nextMove = getNextMove({
      moves,
      previous: previousMoveRef.current ?? getLastMove(),
    });

    previousMoveRef.current = nextMove;
    movesSinceRocketRef.current += 1;
    rememberLastMove(nextMove);
    setMoveCount(moveCount + 1);
    setCurrentMove(nextMove);
  };

  const handleClick = () => {
    if (present === "wrapped") {
      const newGreeting = getHolidayGreeting(new Date());

      setGreeting(newGreeting);
      setPresent("unwrapped");
      setCurrentMove("unwrap");
      // the moves after the present start with the first, whichever came before
      previousMoveRef.current = "unwrap";
      rememberLastMove("unwrap");
      trackEvent({
        event: "snowman_clicked",
        data: { greeting: newGreeting.join(" ") },
      });
    } else if (present === "gone") {
      startPlayMove();
    } else if (currentMove === "unwrap") {
      // an impatient second click brings up the card, rather than putting it away unseen
      setCurrentMove(null);
    } else {
      setPresent("gone");
    }
  };

  const startPlayMove = () => {
    // each time it comes and once a round, without taking the turn of another move
    if (
      getIsRocketTime(new Date()) &&
      movesSinceRocketRef.current >= PLAY_MOVES.length
    ) {
      movesSinceRocketRef.current = 0;
      setMoveCount(moveCount + 1);
      setCurrentMove("rocket");
    } else {
      startNextMove(PLAY_MOVES);
    }
  };

  const startIdleMove = () => {
    if (present === "wrapped") {
      startNextMove(PRESENT_IDLE_MOVES);
    } else if (present === "gone") {
      startPlayMove();
    }
    // with the card up, its hand is taken
  };

  const handlePauseEnd = useEffectEvent(startIdleMove);
  /** How long it stands before its next opening move, if it is standing and has one left. */
  const openingPause =
    move || present === "unwrapped" ? undefined : OPENING_PAUSES[moveCount];

  useEffect(() => {
    if (openingPause === undefined) return;

    const timeout = window.setTimeout(handlePauseEnd, openingPause);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [openingPause]);

  const handleMoveEnd = () => {
    if (isLeaving) {
      onGone();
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
        ref={buttonRef}
        type="button"
        disabled={isLeaving}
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
          gaze={gaze}
          onRoutineEnd={startIdleMove}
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
  /** Where it looks instead of around, `null` while no cursor is near. */
  gaze: Gaze | null;
  /** Called each time the routine is through, before it starts over. */
  onRoutineEnd: () => void;
  onMoveEnd: () => void;
}

/**
 * It blinks, and every 30 seconds goes through one routine: hop, look around, wave, walk to
 * the right, tip its hat, scarf in the wind, walk back (the `snowman-*` keyframes in
 * `tailwind.config.ts`). After each round it does one of its moves (`snowman-moves.ts`), and
 * the first few in quick succession after it came. Its eyes follow a cursor that is near.
 * None of it needs a Reduced Motion fallback, as there is no snow then.
 */
function SnowmanDrawing({
  present,
  greeting,
  move,
  gaze,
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
        <Pixels rows={TORSO} top={8} />
        <g className="animate-snowman-scarf">
          <Pixels rows={SCARF_END} top={9} left={7} />
        </g>
        <g transform={`translate(${gaze?.headX ?? 0} 0)`}>
          <Pixels rows={HEAD} top={3} />
          {/* Hidden rather than removed too, to stay in step with the walk */}
          <g className={cn("animate-snowman-look", gaze ? "invisible" : "")}>
            <g className="animate-snowman-blink">
              <Pixels rows={EYES} top={5} left={4} />
            </g>
          </g>
          {gaze ? (
            <g data-testid="snowman-gaze" className="animate-snowman-blink">
              <Pixels rows={EYES} top={5 + gaze.eyesY} left={4 + gaze.eyesX} />
            </g>
          ) : null}
          <g className="animate-snowman-hat">
            <Pixels rows={SANTA_HAT} top={-1} left={-1} />
          </g>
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
      <Pixels rows={CARD_TREE} top={CARD_TOP + 5} left={CARD_LEFT + 2} />
      {lines.map((line, index) => {
        return (
          <text
            key={line}
            x={CARD_LEFT + 10}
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
    ? ["Happy New Year!"]
    : ["Merry Christmas", "& Happy New Year!"];
}

/** The rocket goes up from December 31 to January 6, when the Christmas tree comes down too. */
function getIsRocketTime(date: Date) {
  return date.getMonth() === 11 ? date.getDate() === 31 : date.getDate() <= 6;
}

interface NextMoveOptions {
  moves: readonly [SnowmanMoveName, ...SnowmanMoveName[]];
  /** The move before this one, which need not be one of `moves`. */
  previous: string | null;
}

/** The one after `previous`, or the first. */
function getNextMove({ moves, previous }: NextMoveOptions) {
  const names: readonly string[] = moves;

  return moves[names.indexOf(previous ?? "") + 1] ?? moves[0];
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

/**
 * How long it stands before each of its first moves, in milliseconds. It is lively for about a
 * minute after it came, then calms down: the later moves each wait for a round of the routine.
 */
const OPENING_PAUSES = [2500, 4000, 6000, 8000, 10_000];

/** How long it holds up the card, in milliseconds, before it puts it away without a click. */
const CARD_DURATION = 10_000;

/** What it does after a round of its routine while its present is waiting, taking turns. */
const PRESENT_IDLE_MOVES: NextMoveOptions["moves"] = [
  "peek",
  "snowflake",
  "runaway",
  "snowball",
];

/** What it does once the present is gone, when clicked and between rounds, taking turns. */
const PLAY_MOVES: NextMoveOptions["moves"] = [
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

/**
 * The card's measurements, in pixels of the drawing. It starts at the raised hand, and stays
 * above the text under the header buttons, and clear of the first button, when the snowman has
 * walked to the right.
 */
const CARD_LEFT = 15;
const CARD_WIDTH = 57;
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
