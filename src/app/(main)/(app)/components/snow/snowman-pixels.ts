/** The snowman's parts, shared by its routine and its moves. See `Pixels` for the letters. */

/** A Santa hat, its tip folded over so that the pompom hangs beside the head. */
export const SANTA_HAT = [
  "......rrrr..",
  "....rrrrrrr.",
  ".ssrrdrrrrrr",
  "swwswwwwwwws",
  "swwssssssss.",
  ".ss.........",
];

/** Its first row is the top of the head, seen only while the hat is off. */
export const HEAD = [
  "....sssss...",
  "...swwwwws..",
  "..swwwwwwws.",
  "..swwwooows.",
  "..swwwwwwws.",
];

export const TORSO = [
  "..ggggggggg.",
  ".swwwwwwwwws",
  ".swwwkwwwwws",
  ".swwwwwwwwws",
  ".swwwkwwwwws",
  "..swwwwwwws.",
  "...sssssss..",
];

export const EYES = ["k...k"];

export const SHUT_EYES = ["s...s"];

export const SCARF_END = ["gg", "gg"];

export const LEFT_ARM = ["..t", ".t.", "t.."];

export const RAISED_LEFT_ARM = ["t..", ".t.", "..t"];

export const RIGHT_SHOULDER = ["t"];

export const RIGHT_FOREARM = ["t.", ".t"];

export const RAISED_FOREARM = [".t", "t."];

/** The other half of a wave. */
export const RAISED_STRAIGHT_FOREARM = ["t", "t"];

/** A present with a bow. */
export const PRESENT = [
  ".yy.yy.",
  "..yyy..",
  "rrryrrr",
  "rrryrrr",
  "yyyyyyy",
  "rrryrrr",
  "rrryrrr",
];

/** The present without its lid and bow. */
export const OPEN_PRESENT = ["rrryrrr", "yyyyyyy", "rrryrrr", "rrryrrr"];

export const PRESENT_LID = PRESENT.slice(0, 3);

/** Where the present is while it hangs from the left hand. */
export const PRESENT_LEFT = -8;
export const PRESENT_TOP = 7;

/** How many pixels tall it is without the hat's tip. Its feet are on the row above this one. */
export const ROWS = 15;

export const COLUMNS = 12;
