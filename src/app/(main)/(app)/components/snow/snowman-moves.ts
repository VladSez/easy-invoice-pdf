import type { PixelsProps } from "./pixels";

/** How the snowman stands in one frame of a move. Offsets are in whole pixels of the drawing. */
export interface SnowmanFrame {
  /** How long the frame is shown, in milliseconds. */
  ms: number;
  /** How far all of it is moved down. Whatever ends up below its feet is not drawn. */
  y?: number;
  /** How far the head, with the eyes and the hat, is moved to the right. */
  headX?: number;
  /** How far down the hat is moved from its place on the head. */
  hatY?: number;
  /** Where the eyes look: to the right and down, negative for left and up. */
  eyesX?: number;
  eyesY?: number;
  /** `covered` while something hangs over them. */
  eyes?: "open" | "shut" | "covered";
  /** `off` once they have fallen, or have yet to come up. */
  arms?: "down" | "right-up" | "up" | "off";
  /** Drawn behind and in front of it. */
  back?: PixelsProps[];
  front?: PixelsProps[];
}

export type SnowmanMoveName = keyof typeof SNOWMAN_MOVES;

/** It follows a snowflake down onto its nose, blinks at it and shakes it off. */
function getSnowflakeFrames(): SnowmanFrame[] {
  const fall = [
    { left: 16, top: -13 },
    { left: 16, top: -11 },
    { left: 17, top: -9 },
    { left: 17, top: -7 },
    { left: 16, top: -5 },
    { left: 15, top: -3 },
    { left: 15, top: -1 },
    { left: 14, top: 1 },
    { left: 13, top: 2 },
    { left: 12, top: 3 },
    { left: 11, top: 4 },
  ];
  const onNose = getSnowflakeAt({ left: 10, top: 5 });

  return [
    ...fall.map((position, index) => {
      return {
        ms: 170,
        // it notices the flake a little late
        eyesX: index > 2 ? 1 : 0,
        eyesY: index > 2 && index < 9 ? -1 : 0,
        front: getSnowflakeAt(position),
      };
    }),
    { ms: 820, eyesX: 1, front: onNose },
    { ms: 130, eyesX: 1, eyes: "shut", front: onNose },
    { ms: 500, eyesX: 1, front: onNose },
    {
      ms: 110,
      headX: 1,
      eyesX: 1,
      front: getSnowflakeAt({ left: 11, top: 5 }),
    },
    {
      ms: 110,
      headX: -1,
      eyesX: 1,
      front: getSnowflakeAt({ left: 12, top: 4 }),
    },
    {
      ms: 110,
      headX: 1,
      eyesX: 1,
      front: getSnowflakeAt({ left: 14, top: 5 }),
    },
    { ms: 160, eyesX: 1, front: getSnowflakeAt({ left: 15, top: 8 }) },
    { ms: 160, eyesX: 1, front: getSnowflakeAt({ left: 16, top: 11 }) },
    { ms: 400, eyesX: 1, front: getSnowflakeAt({ left: 16, top: 13 }) },
  ];
}

/** It tosses a snowball twice; the third throw goes too high and lands on its own hat. */
function getSnowballFrames(): SnowmanFrame[] {
  const inHand = { left: 13, top: 3 };
  const toss = [1, -1, -2, -2, -1, 1, 3].map((top): SnowmanFrame => {
    return {
      ms: 80,
      eyesX: 1,
      arms: "right-up",
      front: getSnowballAt({ left: 13, top }),
    };
  });
  const highThrow = [
    { left: 13, top: -1 },
    { left: 12, top: -5 },
    { left: 11, top: -8 },
    { left: 10, top: -10 },
    { left: 9, top: -11 },
    { left: 8, top: -11 },
    { left: 7, top: -10 },
    { left: 6, top: -8 },
  ];
  const heap = { rows: SNOW_HEAP, left: 3, top: -2 };

  return [
    { ms: 250, eyesX: 1, front: getSnowballAt({ left: 14, top: 11 }) },
    { ms: 350, eyesX: 1, arms: "right-up", front: getSnowballAt(inHand) },
    ...toss,
    { ms: 200, eyesX: 1, arms: "right-up", front: getSnowballAt(inHand) },
    ...toss,
    { ms: 300, eyesX: 1, arms: "right-up", front: getSnowballAt(inHand) },
    ...highThrow.map(({ left, top }): SnowmanFrame => {
      return {
        ms: 75,
        eyesX: left > 9 ? 1 : 0,
        eyesY: -1,
        arms: left > 10 ? "right-up" : "down",
        front: getSnowballAt({ left, top }),
      };
    }),
    { ms: 75, eyes: "shut", front: getSnowballAt({ left: 5, top: -4 }) },
    // it breaks up, and pushes the hat down over the eyes
    {
      ms: 80,
      hatY: 1,
      eyes: "covered",
      front: [heap, ...getSpecks({ left: -2, right: 14, top: -3 })],
    },
    {
      ms: 900,
      hatY: 1,
      eyes: "covered",
      front: [heap, ...getSpecks({ left: -3, right: 15, top: 14 })],
    },
    { ms: 90, headX: -1, hatY: 1, eyes: "covered", front: [heap] },
    {
      ms: 90,
      headX: 1,
      eyes: "shut",
      front: getSpecks({ left: -2, right: 13, top: 0 }),
    },
    {
      ms: 90,
      headX: -1,
      eyes: "shut",
      front: getSpecks({ left: -4, right: 15, top: 5 }),
    },
    {
      ms: 90,
      headX: 1,
      eyes: "shut",
      front: getSpecks({ left: -5, right: 16, top: 10 }),
    },
    { ms: 300, front: getSpecks({ left: -5, right: 16, top: 14 }) },
  ];
}

/** Five hops in a flurry of snow, with the invoice held up. */
function getCheerFrames(): SnowmanFrame[] {
  const hop = [
    { y: -1, ms: 65 },
    { y: -3, ms: 65 },
    { y: -4, ms: 130 },
    { y: -3, ms: 65 },
    { y: -1, ms: 65 },
    { y: 0, ms: 130 },
  ];
  const hops = [...hop, ...hop, ...hop, ...hop, ...hop];

  return [
    { ms: 110, hatY: 1, eyes: "covered" },
    ...hops.map(({ y, ms }, index): SnowmanFrame => {
      const isComingDown = index % hop.length === 3 || index % hop.length === 4;

      return {
        ms,
        y,
        arms: "up",
        hatY: isComingDown ? -1 : 0,
        front: getInvoicePageAt(y - 2),
        back: FLURRY.map(({ left, top }) => {
          return { rows: ["i"], left, top: top + index };
        }),
      };
    }),
    { ms: 1500, arms: "right-up", front: getInvoicePageAt(-2) },
    { ms: 130, arms: "right-up", eyes: "shut", front: getInvoicePageAt(-2) },
    { ms: 900, arms: "right-up", front: getInvoicePageAt(-2) },
    { ms: 90, front: getInvoicePageAt(3) },
    { ms: 90, front: getInvoicePageAt(9) },
  ];
}

/** It sinks into a puddle, the hat last. */
function getMeltFrames(): SnowmanFrame[] {
  return [
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((y): SnowmanFrame => {
      return {
        ms: 130,
        y,
        arms: y > 3 ? "off" : "down",
        back: [getPuddle(y)],
        front: y > 3 ? FALLEN_ARMS : [],
      };
    }),
    { ms: 500, y: 10, arms: "off", back: [getPuddle(10)] },
    ...[11, 13, 15, 17].map((y): SnowmanFrame => {
      return { ms: 110, y, arms: "off", back: [getPuddle(20 - y)] };
    }),
  ];
}

/** It jumps up out of the snow, and the hat lands a moment later. */
function getRebuildFrames(): SnowmanFrame[] {
  return [
    ...[12, 8, 4, 1].map((y): SnowmanFrame => {
      return {
        ms: 80,
        y,
        arms: y > 3 ? "off" : "down",
        back: [getPuddle(Math.min(y, 10))],
      };
    }),
    { ms: 80, y: -2, arms: "up", hatY: -1 },
    { ms: 80, y: -3, arms: "up", hatY: -2 },
    { ms: 80, y: -1, hatY: -2 },
    { ms: 110, hatY: 1, eyes: "covered" },
  ];
}

interface Position {
  left: number;
  top: number;
}

function getSnowflakeAt({ left, top }: Position): PixelsProps[] {
  return [{ rows: SNOWFLAKE, left, top }];
}

function getSnowballAt({ left, top }: Position): PixelsProps[] {
  return [{ rows: SNOWBALL, left, top }];
}

/** The invoice in its raised right hand, at the given row. */
function getInvoicePageAt(top: number): PixelsProps[] {
  return [{ rows: INVOICE_PAGE, left: 11, top }];
}

interface SpecksOptions {
  /** The columns of the two specks. */
  left: number;
  right: number;
  /** The row both are on. */
  top: number;
}

/** Bits of snow flying off to either side. */
function getSpecks({ left, right, top }: SpecksOptions): PixelsProps[] {
  return [
    { rows: ["s"], left, top },
    { rows: ["s"], left: right, top },
  ];
}

/** The puddle around its feet, the wider the more of it has melted (0 to 10). */
function getPuddle(melted: number): PixelsProps {
  const width = 9 + melted * 2;

  return {
    rows: ["s".repeat(width), "w".repeat(width)],
    left: 6 - Math.floor(width / 2),
    top: 13,
  };
}

const SNOWFLAKE = [".i.", "iii", ".i."];

const SNOWBALL = [".ss.", "swws", "swws", ".ss."];

/** What is left of the snowball on the hat. */
const SNOW_HEAP = ["..ssss..", ".swwwws.", "swwwwwws"];

const INVOICE_PAGE = [
  "sssssss",
  "swwwwws",
  "swbbwws",
  "swwwwws",
  "swsssws",
  "swwwwws",
  "swsssws",
  "swwwwws",
  "sssssss",
];

const FALLEN_ARMS: PixelsProps[] = [
  { rows: ["ttt"], left: -6, top: 12 },
  { rows: ["ttt"], left: 16, top: 12 },
];

/** Where the flakes of the cheer start falling. */
const FLURRY = [
  { left: -6, top: -6 },
  { left: -3, top: -9 },
  { left: 2, top: -11 },
  { left: 8, top: -11 },
  { left: 21, top: -8 },
  { left: 23, top: -4 },
];

/** Everything the snowman does besides its routine, frame by frame. */
export const SNOWMAN_MOVES = {
  snowflake: getSnowflakeFrames(),
  snowball: getSnowballFrames(),
  cheer: getCheerFrames(),
  melt: getMeltFrames(),
  rebuild: getRebuildFrames(),
};
