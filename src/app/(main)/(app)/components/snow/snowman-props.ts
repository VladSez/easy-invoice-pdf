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
