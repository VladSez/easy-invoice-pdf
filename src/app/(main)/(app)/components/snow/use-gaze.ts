import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import { COLUMNS, ROWS } from "./snowman-pixels";

/** Where the snowman looks, in whole pixels of its drawing. */
export interface Gaze {
  /** How far its head leans to the right, negative for left. */
  headX: number;
  /** How far its eyes are moved to the right and down. */
  eyesX: number;
  eyesY: number;
}

interface UseGazeOptions {
  /** What the cursor has to come close to. */
  ref: RefObject<HTMLElement | null>;
  /** CSS pixels per pixel of the drawing. */
  pixelSize: number;
  /**
   * Called when the cursor has come right up to it, and again only after it has been away.
   * Returns whether it was greeted: if not, the next movement tries again.
   */
  onApproach: (gaze: Gaze) => boolean;
}

/**
 * Follows the cursor while it moves around nearby. `null` when it is further away, or has been
 * still for a while. A finger does not count: it only touches down to scroll or tap.
 */
export function useGaze({ ref, pixelSize, onApproach }: UseGazeOptions) {
  const [gaze, setGaze] = useState<Gaze | null>(null);
  const isGreetedRef = useRef(false);

  const handlePointerMove = useEffectEvent((event: PointerEvent) => {
    const box = ref.current?.getBoundingClientRect();

    if (!box || event.pointerType === "touch") return;

    const x = (event.clientX - box.left) / pixelSize;
    const y = (event.clientY - box.top) / pixelSize;
    const distance = Math.hypot(x - COLUMNS / 2, y - ROWS / 2);

    if (distance > SIGHT) {
      isGreetedRef.current = false;
      setGaze(null);
      return;
    }

    const nextGaze = getGaze({ x, y });

    setGaze((current) => {
      return current && isSameGaze({ one: current, other: nextGaze })
        ? current
        : nextGaze;
    });

    if (distance < REACH && !isGreetedRef.current) {
      isGreetedRef.current = onApproach(nextGaze);
    }
  });

  useEffect(() => {
    let timeout: number | undefined;
    const followCursor = (event: PointerEvent) => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        setGaze(null);
      }, ATTENTION_SPAN);
      handlePointerMove(event);
    };

    window.addEventListener("pointermove", followCursor, { passive: true });

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("pointermove", followCursor);
    };
  }, []);

  return gaze;
}

/** `x` and `y` are where the cursor is in the drawing. */
function getGaze({ x, y }: Record<"x" | "y", number>): Gaze {
  return {
    headX: getSide({ value: x, from: -4, to: 14 }),
    eyesX: getSide({ value: x, from: 1, to: 9 }),
    eyesY: y < -5 ? -1 : 0,
  };
}

interface SideOptions {
  value: number;
  from: number;
  to: number;
}

/** -1 before the range, 1 past it, 0 within. */
function getSide({ value, from, to }: SideOptions) {
  if (value < from) return -1;

  return value > to ? 1 : 0;
}

interface SameGazeOptions {
  one: Gaze;
  other: Gaze;
}

function isSameGaze({ one, other }: SameGazeOptions) {
  return (
    one.headX === other.headX &&
    one.eyesX === other.eyesX &&
    one.eyesY === other.eyesY
  );
}

/** How far it sees and how close it greets, from its middle, in pixels of the drawing. */
const SIGHT = 120;
const REACH = 24;

/** How long it keeps looking at a cursor that no longer moves, in milliseconds. */
const ATTENTION_SPAN = 2000;
