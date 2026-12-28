import type { PixelsProps } from "./pixels";

/** What the snowman plays with, and who visits it. See `Pixels` for the letters. */

export const SNOWBALL = [".ss.", "swws", "swws", ".ss."];

export const BIG_SNOWBALL = [
  "..ssss..",
  ".swwwws.",
  "swwwwwws",
  "swwwwwws",
  "swwwwwws",
  ".swwwws.",
  "..ssss..",
];

/** The snowman's nose, once it is off. */
export const CARROT = ["ooo"];

/** All that is seen of the tiny snowman while it is in the present. */
export const TINY_SNOWMAN_HEAD = [
  "..rrrr.",
  ".rrrrrr",
  ".sssss.",
  "swkwkws",
  "swwooos",
  ".sssss.",
];

const TINY_SNOWMAN_BODY = [".ggggg.", ".swwws.", "swwkwws", ".sssss."];

export const TINY_SNOWMAN = [...TINY_SNOWMAN_HEAD, ...TINY_SNOWMAN_BODY];

export const TINY_SNOWMAN_LEFT = mirror(TINY_SNOWMAN);

export const RABBIT = [
  ".e.e.....",
  ".e.e.....",
  ".eeee....",
  "ekwwe....",
  "ewwweeee.",
  ".eewwwwwe",
  "..ewwwwww",
  "..ewewwe.",
  "..eeeeee.",
];

/** On its belly, the beak on the left and the feet on the right. */
export const PENGUIN = [
  "..kkkkkkkk..",
  ".kwkkkkkkkk.",
  "ookkkkkkkkkk",
  ".kwwwwwwwkk.",
  "..wwwwwwoo..",
];

/** What the snowman is made of when it is built, and falls into when it comes apart. */
export const BIG_BODY_BALL = [
  "...sssss...",
  "..swwwwws..",
  ".swwwwwwws.",
  "swwwwwwwwws",
  "swwwwwwwwws",
  "swwwwwwwwws",
  ".swwwwwwws.",
  "..sssssss..",
];

export const HEAD_BALL = [
  "..sssss..",
  ".swwwwws.",
  "swwwwwwws",
  "swwwwwwws",
  ".swwwwws.",
  "..sssss..",
];

export const LOW_HEAP = [
  "....sssss...",
  "..sswwwwwss.",
  ".swwwwwwwwws",
  "swwwwwwwwwws",
];

export const HIGH_HEAP = [
  "....sssss....",
  "...swwwwwss..",
  "..swwwwwwwws.",
  ".swwwwwwwwwws",
  ".swwwwwwwwwws",
  "swwwwwwwwwwws",
  "swwwwwwwwwwws",
  "swwwwwwwwwwws",
];

/** A present big enough to hold it. */
export const GIFT_BOX = [
  "rrrrrryyrrrrrr",
  "rrrrrryyrrrrrr",
  "rrrrrryyrrrrrr",
  "yyyyyyyyyyyyyy",
  "yyyyyyyyyyyyyy",
  "rrrrrryyrrrrrr",
  "rrrrrryyrrrrrr",
  "rrrrrryyrrrrrr",
];

export const GIFT_BOX_LID = [
  "....yy....yy....",
  "...y..y..y..y...",
  "....yyyyyyyy....",
  "rrrrrrryyrrrrrrr",
  "rrrrrrryyrrrrrrr",
];

/** Where the present it brings is while it has yet to come up, or once it has sunk. */
export const UNDERGROUND = { y: 8 };

/** The puddle around the snowman's feet, the wider the more of it has melted (0 to 10). */
export function getPuddle(melted: number): PixelsProps {
  const width = 9 + melted * 2;

  return {
    rows: ["s".repeat(width), "w".repeat(width)],
    left: 6 - Math.floor(width / 2),
    top: 13,
  };
}

/** The drawing facing the other way. Its rows have to be equally long. */
export function mirror(rows: readonly string[]) {
  return rows.map((row) => {
    return Array.from(row).reverse().join("");
  });
}

interface SpecksOptions {
  /** The columns of the two specks. */
  left: number;
  right: number;
  /** The row both are on. */
  top: number;
}

/** Bits of snow flying off to either side. */
export function getSpecks({ left, right, top }: SpecksOptions): PixelsProps[] {
  return [
    { rows: ["s"], left, top },
    { rows: ["s"], left: right, top },
  ];
}

interface RollingBallOptions {
  rows: readonly string[];
  left: number;
  top: number;
  /** Every step turns it a quarter to the left. */
  step: number;
}

/** A snowball with a mark on it that goes round. */
export function getRollingBall({
  rows,
  left,
  top,
  step,
}: RollingBallOptions): PixelsProps[] {
  const middleX = Math.floor((rows[0]?.length ?? 0) / 2);
  const middleY = Math.floor(rows.length / 2);
  const mark = [
    { left: middleX, top: 2 },
    { left: 2, top: middleY },
    { left: middleX, top: 2 * middleY - 2 },
    { left: 2 * middleX - 2, top: middleY },
  ][step % 4] ?? { left: middleX, top: middleY };

  return [
    { rows, left, top },
    { rows: ["s"], left: left + mark.left, top: top + mark.top },
  ];
}
