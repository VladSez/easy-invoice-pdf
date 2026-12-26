"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { Pixels } from "./pixels";
import { useIsWinter } from "./use-snow";

/**
 * A pixel-art Christmas tree with twinkling lights, up from December until Epiphany
 * (January 6), also with the snow turned off. Purely decorative: it takes no clicks and is
 * hidden from assistive tech.
 */
export function ChristmasTree({ className }: { className?: string }) {
  const isWinter = useIsWinter();
  const [isUp] = useState(() => {
    return isChristmasTime(new Date());
  });

  return isWinter && isUp ? (
    <svg
      viewBox={`0 0 ${COLUMNS} ${TREE.length}`}
      width={COLUMNS * PIXEL_SIZE}
      height={TREE.length * PIXEL_SIZE}
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-testid="christmas-tree"
      className={cn("pointer-events-none", className)}
    >
      <Pixels rows={TREE} />
      {/* No Reduced Motion fallback, as there is no tree then */}
      <g className="animate-tree-twinkle">
        <Pixels rows={LIGHTS} top={4} />
      </g>
      <g className="animate-tree-twinkle-offset">
        <Pixels rows={OTHER_LIGHTS} top={4} />
      </g>
    </svg>
  ) : null;
}

/** The other decorations last until the end of January, the tree doesn't. */
function isChristmasTime(date: Date) {
  return date.getMonth() !== 0 || date.getDate() <= 6;
}

/** CSS pixels per pixel of the drawing. */
const PIXEL_SIZE = 2;

const COLUMNS = 13;

/** The top four rows are the star, its two legs astride the tip of the tree. */
const TREE = [
  "......o......",
  "....ooooo....",
  ".....ooo.....",
  ".....ogo.....",
  "....gggff....",
  "...gggggff...",
  ".....ggf.....",
  "....gggff....",
  "...gggggff...",
  "..ggggggfff..",
  "....gggff....",
  "...gggggff...",
  "..ggggggfff..",
  ".ggggggggfff.",
  "gggggggggffff",
  ".....ttt.....",
  ".....ttt.....",
];

/** The lights take turns: while these are bright, {@link OTHER_LIGHTS} are dimmed. */
const LIGHTS = [
  ".....r.......",
  "........y....",
  ".............",
  ".............",
  "....b........",
  ".......y.....",
  ".............",
  ".............",
  ".....r...b...",
  ".............",
  "..y....r.....",
];

const OTHER_LIGHTS = [
  ".......b.....",
  ".....y.......",
  ".............",
  "......r......",
  ".............",
  "...r.....y...",
  ".............",
  "......b......",
  ".............",
  "...b....y....",
  "..........r..",
];
