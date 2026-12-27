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

/** How many pixels tall it is without the hat's tip. Its feet are on the row above this one. */
export const ROWS = 15;
