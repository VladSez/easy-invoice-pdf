import type { PixelsProps } from "./pixels";
import type { SnowmanFrame } from "./snowman-frame";
import { SANTA_HAT } from "./snowman-pixels";
import {
  BIG_BODY_BALL,
  GIFT_BOX,
  GIFT_BOX_LID,
  HEAD_BALL,
  HIGH_HEAP,
  LOW_HEAP,
  UNDERGROUND,
  getRollingBall,
  getSpecks,
} from "./snowman-props";

/** The hat comes up, then the eyes. It looks both ways, ducks, and hops up for real. */
export function getPeekOutFrames(): SnowmanFrame[] {
  const hiding = { arms: "off", present: UNDERGROUND } as const;

  return [
    ...[14, 12, 10].map((y): SnowmanFrame => {
      return { ...hiding, ms: 70, y };
    }),
    { ...hiding, ms: 420, y: 9, eyesX: -1 },
    { ...hiding, ms: 420, y: 9, eyesX: 1 },
    { ...hiding, ms: 110, y: 9, eyes: "shut" },
    { ...hiding, ms: 70, y: 12 },
    { ...hiding, ms: 70, y: 15 },
    { ...hiding, ms: 260, isGone: true },
    { ...hiding, ms: 60, y: 9, present: { y: 6 } },
    { ...hiding, ms: 60, y: 4, present: { y: 2 } },
    { ms: 70, y: -1, arms: "up" },
    { ms: 80, y: -4, arms: "up", hatY: -1 },
    { ms: 80, y: -4, arms: "up", hatY: -3 },
    { ms: 70, y: -2, arms: "up", hatY: -3 },
    { ms: 90, y: 1, front: getSpecks({ left: -3, right: 15, top: 13 }) },
    { ms: 90, hatY: -1, front: getSpecks({ left: -5, right: 17, top: 12 }) },
    { ms: 110, hatY: 1, eyes: "covered" },
  ];
}

/** A big snowball rolls in, a small one hops on top, and with the hat on it comes to life. */
export function getSnowballsFrames(): SnowmanFrame[] {
  const body = { rows: BIG_BODY_BALL, left: 0, top: 7 };
  const head = { rows: HEAD_BALL, left: 2, top: 2 };
  const waiting = { isGone: true, present: UNDERGROUND } as const;

  return [
    // up from behind the preview
    ...[13, 10, 8, 7].map((top, step): SnowmanFrame => {
      return {
        ...waiting,
        ms: 55,
        front: getRollingBall({ rows: BIG_BODY_BALL, left: 33, top, step }),
      };
    }),
    ...[28, 23, 18, 13, 9, 5, 2, 0].map((left, step): SnowmanFrame => {
      return {
        ...waiting,
        ms: 55,
        front: getRollingBall({ rows: BIG_BODY_BALL, left, top: 7, step }),
      };
    }),
    ...[
      { left: 33, top: 11 },
      { left: 30, top: 6 },
      { left: 25, top: 1 },
      { left: 19, top: -3 },
      { left: 13, top: -5 },
      { left: 8, top: -4 },
      { left: 4, top: -1 },
    ].map((position, step): SnowmanFrame => {
      return {
        ...waiting,
        ms: 60,
        front: [
          ...getRollingBall({ rows: HEAD_BALL, ...position, step }),
          body,
        ],
      };
    }),
    { ...waiting, ms: 90, front: [body, { ...head, top: 3 }] },
    { ...waiting, ms: 110, front: [body, head] },
    // the present comes up beside it while the hat falls
    ...[
      { hatTop: -24, presentY: 6 },
      { hatTop: -18, presentY: 4 },
      { hatTop: -12, presentY: 2 },
      { hatTop: -6, presentY: 1 },
    ].map(({ hatTop, presentY }): SnowmanFrame => {
      return {
        ms: 55,
        isGone: true,
        present: { y: presentY },
        front: [body, head, { rows: SANTA_HAT, left: -1, top: hatTop }],
      };
    }),
    { ms: 120, hatY: 1, eyes: "covered", arms: "off" },
    { ms: 80, y: -2, arms: "up" },
    {
      ms: 90,
      y: -3,
      hatY: -1,
      arms: "up",
      front: [
        { rows: ["y"], left: -4, top: 1 },
        { rows: ["y"], left: 17, top: 0 },
        { rows: ["y"], left: -5, top: 8 },
        { rows: ["y"], left: 18, top: 8 },
      ],
    },
    { ms: 80, y: -1, arms: "up" },
  ];
}

/** It floats down from the top of the page, and the parachute settles beside it. */
export function getParachuteFrames(): SnowmanFrame[] {
  return [
    ...[0, 0, 0, 1, 1, 2, 2, 1, 1, 0, -1, -1, -2, -1, -1, 0, 0].map(
      (x, index): SnowmanFrame => {
        const y = -48 + index * 3;

        return {
          ms: 75,
          x,
          y,
          eyesY: 1,
          scarfX: index % 2,
          arms: "up",
          back: [{ rows: PARACHUTE, left: x - 4, top: y - 8 }],
        };
      },
    ),
    {
      ms: 90,
      y: 1,
      arms: "up",
      back: [{ rows: PARACHUTE, left: -3, top: -5 }],
      front: getSpecks({ left: -3, right: 15, top: 13 }),
    },
    {
      ms: 90,
      hatY: -1,
      back: [{ rows: PARACHUTE.slice(0, 5), left: 1, top: 1 }],
    },
    {
      ms: 90,
      eyesX: 1,
      back: [{ rows: PARACHUTE.slice(0, 5), left: 5, top: 6 }],
    },
    {
      ms: 90,
      eyesX: 1,
      eyesY: 1,
      back: [{ rows: PARACHUTE.slice(1, 4), left: 8, top: 11 }],
    },
    {
      ms: 90,
      eyesX: 1,
      eyesY: 1,
      back: [{ rows: PARACHUTE.slice(2, 4), left: 9, top: 13 }],
    },
  ];
}

/** Snow piles up into a heap, which shakes, and it bursts out. */
export function getSnowdriftFrames(): SnowmanFrame[] {
  const waiting = { isGone: true, present: UNDERGROUND } as const;
  const highHeap = { rows: HIGH_HEAP, left: -1, top: 7 };

  return [
    ...Array.from({ length: 14 }, (_, step): SnowmanFrame => {
      return {
        ...waiting,
        ms: 70,
        front: [...getSnowfallAt(step), ...getGrowingHeap(step)],
      };
    }),
    { ...waiting, ms: 200, front: [highHeap] },
    ...[
      { left: -2, presentY: 6 },
      { left: 0, presentY: 4 },
      { left: -2, presentY: 2 },
      { left: 0, presentY: 1 },
    ].map(({ left, presentY }): SnowmanFrame => {
      return {
        ms: 70,
        isGone: true,
        present: { y: presentY },
        front: [{ ...highHeap, left }],
      };
    }),
    {
      ms: 60,
      eyes: "shut",
      arms: "off",
      front: [...getClumpsAt(0), { rows: LOW_HEAP, left: 0, top: 11 }],
    },
    { ms: 80, y: -3, hatY: -1, arms: "up", front: getClumpsAt(1) },
    { ms: 90, y: -4, hatY: -2, arms: "up", front: getClumpsAt(2) },
    { ms: 80, y: -2, hatY: -2, arms: "up", front: getClumpsAt(4) },
    { ms: 90, y: 1, front: getClumpsAt(6) },
    { ms: 110, hatY: 1, eyes: "covered", front: getClumpsAt(7) },
  ];
}

/** A big present comes up and rattles. The lid flies off, and it springs out. */
export function getGiftBoxFrames(): SnowmanFrame[] {
  const waiting = { isGone: true, present: UNDERGROUND } as const;
  const getRattle = (lefts: number[]) => {
    return lefts.map((left): SnowmanFrame => {
      return { ...waiting, ms: 60, front: getShutBox({ left }) };
    });
  };
  const box = { rows: GIFT_BOX, left: -1, top: 7 };

  return [
    ...[11, 6, 2, -1, 0].map((sunk): SnowmanFrame => {
      return { ...waiting, ms: 60, front: getShutBox({ sunk }) };
    }),
    { ...waiting, ms: 220, front: getShutBox({}) },
    ...getRattle([1, -1, 1, -1]),
    { ...waiting, ms: 160, front: getShutBox({}) },
    ...getRattle([1, -1]),
    {
      ms: 60,
      y: 4,
      arms: "off",
      present: UNDERGROUND,
      front: [box, { rows: GIFT_BOX_LID, left: -1, top: -4 }],
    },
    // the box sinks away under it while it is in the air
    ...[
      { ms: 70, y: -3, hatY: -1, sunk: 0, lidLeft: 4, lidTop: -12 },
      { ms: 90, y: -8, hatY: -1, sunk: 0, lidLeft: 10, lidTop: -14 },
      { ms: 90, y: -9, hatY: -2, sunk: 3, lidLeft: 16, lidTop: -10 },
      { ms: 80, y: -7, hatY: -3, sunk: 6, lidLeft: 20, lidTop: -2 },
      { ms: 70, y: -3, hatY: -3, sunk: 8, lidLeft: 22, lidTop: 7 },
    ].map(({ sunk, lidLeft, lidTop, ...pose }): SnowmanFrame => {
      return {
        ...pose,
        arms: "up",
        front: [
          { ...box, top: box.top + sunk },
          { rows: GIFT_BOX_LID, left: lidLeft, top: lidTop },
        ],
      };
    }),
    {
      ms: 90,
      y: 1,
      front: [
        { rows: GIFT_BOX_LID, left: 23, top: 13 },
        ...getSpecks({ left: -3, right: 15, top: 13 }),
      ],
    },
    { ms: 110, hatY: 1, eyes: "covered" },
  ];
}

interface ShutBoxOptions {
  left?: number;
  /** How far it is behind the preview. */
  sunk?: number;
}

function getShutBox({ left = 0, sunk = 0 }: ShutBoxOptions): PixelsProps[] {
  return [
    { rows: GIFT_BOX, left: -1 + left, top: 7 + sunk },
    { rows: GIFT_BOX_LID, left: -2 + left, top: 3 + sunk },
  ];
}

/** Five flakes, each starting from another height. */
function getSnowfallAt(step: number): PixelsProps[] {
  return [
    { left: 2, start: 0 },
    { left: 6, start: 27 },
    { left: 10, start: 12 },
    { left: -1, start: 42 },
    { left: 13, start: 33 },
  ].map(({ left, start }) => {
    return {
      rows: ["s"],
      left: left + (step % 2),
      top: -30 + ((step * 5 + start) % 42),
    };
  });
}

function getGrowingHeap(step: number): PixelsProps[] {
  if (step < 5) return [];
  if (step < 8) return [{ rows: FIRST_SNOW, left: 0, top: 13 }];
  if (step < 11) return [{ rows: LOW_HEAP, left: 0, top: 11 }];

  return [{ rows: HIGH_HEAP, left: -1, top: 7 }];
}

/** What it burst out of, flying off in an arc. */
function getClumpsAt(step: number): PixelsProps[] {
  return [
    { left: -2, top: 5 },
    { left: 2, top: 0 },
    { left: 10, top: 0 },
    { left: 14, top: 5 },
    { left: -1, top: 10 },
    { left: 13, top: 10 },
  ].map(({ left, top }) => {
    return {
      rows: ["ss", "ss"],
      left: Math.round(left + (left - 6) * step * 0.25),
      top: Math.round(top - step * 1.6 + step * step * 0.35),
    };
  });
}

const FIRST_SNOW = ["...ssssss...", "sswwwwwwwwss"];

const PARACHUTE = [
  ".......rrrrrrr.......",
  "....rrrgggrrrgggrr...",
  "..rrrrggggrrrggggrrr.",
  ".rrrrgggggrrrgggggrrr",
  ".rr.rr.gg.rrr.gg.rr.r",
  "..e...............e..",
  "...e.............e...",
  "....e...........e....",
  ".....e.........e.....",
];
