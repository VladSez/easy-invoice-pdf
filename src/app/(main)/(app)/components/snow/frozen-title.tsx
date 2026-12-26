"use client";

import { cn } from "@/lib/utils";

import { ChristmasTree } from "./christmas-tree";
import { Icicle } from "./icicle";
import { useIsWinter } from "./use-snow";

/**
 * The app's name in the header. In winter the letters are icy blue, with frost on top and
 * icicles below, and at Christmas time a tree stands next to them. They stay when
 * the snow is turned off.
 */
export function FrozenTitle() {
  const isFrozen = useIsWinter();

  return (
    // `will-change-transform` keeps the frozen title on its own layer all the time. Otherwise iOS
    // lays it out in layers differently while the snow falls behind it, and the ice and the tree,
    // which sit at fractions of a pixel, jump by up to a pixel each time the snow is toggled
    <p
      className={cn(
        "relative w-fit whitespace-nowrap text-xl font-bold text-slate-800 lg:text-2xl",
        isFrozen ? "will-change-transform" : "",
      )}
    >
      <span
        className={cn(
          isFrozen
            ? "bg-gradient-to-b from-sky-700 from-25% to-[#1e3a5f] to-80% bg-clip-text text-transparent"
            : "",
        )}
      >
        {TITLE}
      </span>
      {isFrozen ? <TitleFrost /> : null}
      {/* Starts on a whole pixel, which can't be rounded two ways as the title's width can;
          browsers without `round()` keep `left-full`.
          Under 360px it would touch the GitHub button in the corner */}
      <ChristmasTree className="absolute bottom-[3px] left-full ml-1 supports-[left:round(up,1px,1px)]:left-[round(up,100%,1px)] max-[359px]:hidden" />
    </p>
  );
}

/**
 * The frost and icicles, laid over the title. An invisible copy of each letter carries its
 * own ice, so the ice stays on the letters whichever fallback font the visitor gets. The
 * copies are CSS content, which keeps them out of the page's text.
 */
function TitleFrost() {
  return (
    <span
      aria-hidden="true"
      data-testid="title-frost"
      className="pointer-events-none absolute left-0 top-0 select-none"
    >
      {Array.from(TITLE, (letter) => {
        const ice = LETTER_ICE[letter];

        return (
          <span
            key={letter}
            data-letter={letter}
            className="relative text-transparent before:content-[attr(data-letter)]"
          >
            {ice ? <LetterFrost {...ice} /> : null}
          </span>
        );
      })}
    </span>
  );
}

function LetterFrost({ width, frost, icicles }: LetterIce) {
  return (
    <svg
      // y = 0 is the baseline, which Arial puts 0.905em below the top of the letter's box
      viewBox={`0 -${FONT_SIZE} ${width} ${FONT_SIZE}`}
      preserveAspectRatio="none"
      className="absolute left-0 top-[-0.095em] h-[1em] w-full overflow-visible"
    >
      {frost.map((patch) => {
        return (
          <path
            key={patch.from}
            d={getFrostPath(patch)}
            strokeWidth={0.5}
            strokeLinejoin="round"
            className="fill-sky-200 stroke-sky-300"
          />
        );
      })}
      {icicles.map(({ x, length }) => {
        return <Icicle key={x} x={x} y={-0.4} width={2.6} length={length} />;
      })}
    </svg>
  );
}

/** A thin cap of frost that follows the top of the letter, thickest in the middle. */
function getFrostPath({ from, to, top, dropLeft = 0, dropRight = 0 }: Frost) {
  const y = -top;
  const left = y + dropLeft;
  const right = y + dropRight;
  const inset = (to - from) * 0.25;

  return [
    `M${from} ${left + 0.5}`,
    `C${from} ${y - 1.8} ${from + inset} ${y - 1.8} ${(from + to) / 2} ${y - 1.7}`,
    `C${to - inset} ${y - 1.8} ${to} ${y - 1.8} ${to} ${right + 0.5}`,
    `C${to - inset} ${y + 0.5} ${from + inset} ${y + 0.5} ${from} ${left + 0.5}Z`,
  ].join("");
}

const TITLE = "EasyInvoicePDF";

/** The drawings below are in pixels of the title at this font size. */
const FONT_SIZE = 24;

/** Height of a capital and of a lowercase letter in Arial Bold. */
const CAPITAL = 17.2;
const LOWERCASE = 12.5;

/** Keyed by letter, as no letter comes up twice in the title. */
const LETTER_ICE: Record<string, LetterIce> = {
  E: {
    width: 16,
    frost: [{ from: 1.5, to: 14.7, top: CAPITAL }],
    icicles: [
      { x: 3.1, length: 3.6 },
      { x: 8.2, length: 2.8 },
      { x: 13.3, length: 4.6 },
    ],
  },
  a: {
    width: 13.3,
    frost: [
      { from: 1.2, to: 11.9, top: LOWERCASE, dropLeft: 2.4, dropRight: 2.2 },
    ],
    icicles: [
      { x: 5, length: 3 },
      { x: 10.8, length: 5 },
    ],
  },
  s: {
    width: 13.3,
    frost: [
      { from: 1.2, to: 11.8, top: LOWERCASE, dropLeft: 2.2, dropRight: 2.2 },
    ],
    icicles: [
      { x: 4.6, length: 4 },
      { x: 8.6, length: 3 },
    ],
  },
  y: {
    width: 13.3,
    frost: [
      { from: 0.1, to: 4.2, top: LOWERCASE },
      { from: 9.1, to: 13, top: LOWERCASE },
    ],
    icicles: [{ x: 7.8, length: 5.2 }],
  },
  I: {
    width: 6.7,
    frost: [{ from: 1.5, to: 5.4, top: CAPITAL }],
    icicles: [{ x: 3.4, length: 4.4 }],
  },
  n: {
    width: 14.7,
    frost: [
      { from: 1.6, to: 4.8, top: LOWERCASE },
      { from: 5.4, to: 12.8, top: LOWERCASE, dropLeft: 1.2, dropRight: 2 },
    ],
    icicles: [
      { x: 3.4, length: 5.2 },
      { x: 11.4, length: 3.2 },
    ],
  },
  v: {
    width: 13.3,
    frost: [
      { from: 0.1, to: 4.2, top: LOWERCASE },
      { from: 9.1, to: 13, top: LOWERCASE },
    ],
    icicles: [{ x: 6.6, length: 5 }],
  },
  o: {
    width: 14.7,
    frost: [{ from: 1.7, to: 13, top: LOWERCASE, dropLeft: 3, dropRight: 3 }],
    icicles: [{ x: 7.4, length: 3.4 }],
  },
  i: {
    width: 6.7,
    frost: [{ from: 1.4, to: 5.1, top: CAPITAL }],
    icicles: [{ x: 3.2, length: 5.4 }],
  },
  c: {
    width: 13.3,
    frost: [
      { from: 1.6, to: 11.9, top: LOWERCASE, dropLeft: 3, dropRight: 2.6 },
    ],
    icicles: [{ x: 7, length: 3 }],
  },
  e: {
    width: 13.3,
    frost: [
      { from: 1.5, to: 11.6, top: LOWERCASE, dropLeft: 2.8, dropRight: 2.8 },
    ],
    icicles: [{ x: 6.8, length: 5 }],
  },
  P: {
    width: 16,
    frost: [{ from: 1.5, to: 14.2, top: CAPITAL, dropRight: 2.4 }],
    icicles: [{ x: 3.5, length: 3.6 }],
  },
  D: {
    width: 17.3,
    frost: [{ from: 1.5, to: 15, top: CAPITAL, dropRight: 3 }],
    icicles: [
      { x: 3.6, length: 5 },
      { x: 9.2, length: 3.2 },
    ],
  },
  F: {
    width: 14.7,
    frost: [{ from: 1.5, to: 13.6, top: CAPITAL }],
    icicles: [{ x: 3.4, length: 5.4 }],
  },
};

interface Frost {
  from: number;
  to: number;
  /** Height of the letter's top edge over the baseline. */
  top: number;
  /** How far a rounded top curves down towards either end. */
  dropLeft?: number;
  dropRight?: number;
}

interface LetterIce {
  /** Advance width of the letter in Arial Bold. */
  width: number;
  frost: Frost[];
  icicles: {
    x: number;
    length: number;
  }[];
}
