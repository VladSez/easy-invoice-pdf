import type { PixelsProps } from "./pixels";

/**
 * How the snowman stands in one frame of a move. Offsets are in whole pixels of the drawing.
 *
 * On rows 7 to 13 a move has room up to column 45: past that is the text above the preview,
 * once the snowman has walked to the right.
 */
export interface SnowmanFrame {
  /** How long the frame is shown, in milliseconds. */
  ms: number;
  /** How far it is moved to the right, and all it carries with it. */
  x?: number;
  /** How far all of it is moved down. Whatever ends up below its feet is not drawn. */
  y?: number;
  /** How far the head, with the eyes and the hat, is moved to the right. */
  headX?: number;
  /** How far the end of the scarf is moved to the right. */
  scarfX?: number;
  /** How far to the right and down the hat is moved from its place on the head. */
  hatX?: number;
  hatY?: number;
  /** Where the eyes look: to the right and down, negative for left and up. */
  eyesX?: number;
  eyesY?: number;
  /** `covered` while something hangs over them. */
  eyes?: "open" | "shut" | "covered";
  /** `off` once they have fallen, or have yet to come up. */
  arms?: "down" | "left-up" | "right-up" | "up" | "off";
  /** Whether the raised right hand points straight up rather than out, for a wave. */
  isHandStraight?: boolean;
  isNoseGone?: boolean;
  /** Seen from the back: no face and no buttons. */
  isFromBehind?: boolean;
  /** Turned to the other side. */
  isMirrored?: boolean;
  /**
   * How many quarter turns it has made in the air, clockwise unless mirrored. The hat stays
   * upright, as it comes off.
   */
  quarterTurns?: number;
  /** Only what is drawn behind and in front of it is seen. */
  isGone?: boolean;
  /** The head has come off. The hat stays where it is. */
  isHeadGone?: boolean;
  /**
   * How far to the right and down its unopened present is moved from where it hangs, for when
   * it does not go along with the hand. It is seen then even if the snowman is gone.
   */
  present?: { x?: number; y: number };
  /** Drawn behind and in front of it. */
  back?: PixelsProps[];
  front?: PixelsProps[];
}
