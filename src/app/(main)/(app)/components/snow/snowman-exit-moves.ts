import type { PixelsProps } from "./pixels";
import type { SnowmanFrame } from "./snowman-frame";
import {
  HEAD,
  LEFT_ARM,
  RAISED_FOREARM,
  RIGHT_SHOULDER,
  SANTA_HAT,
  SCARF_END,
  SHUT_EYES,
  TORSO,
} from "./snowman-pixels";
import {
  GIFT_BOX,
  GIFT_BOX_LID,
  HEAD_BALL,
  HIGH_HEAP,
  LOW_HEAP,
  UNDERGROUND,
  getRollingBall,
  getSpecks,
} from "./snowman-props";

/** It waves, hops up and drops behind the preview, the hat after it. */
export function getWaveGoodbyeFrames(): SnowmanFrame[] {
  return [
    ...[0, 1, 2, 3, 4].map((wave): SnowmanFrame => {
      return { ms: 150, arms: "right-up", isHandStraight: wave % 2 === 1 };
    }),
    { ms: 120, eyes: "shut" },
    { ms: 80, y: 1 },
    { ms: 70, y: -2, arms: "up" },
    { ms: 70, y: -5, arms: "up" },
    { ms: 70, y: -6, hatY: -1, arms: "up" },
    ...[
      { y: -4, hatY: -2 },
      { y: 1, hatY: -3 },
      { y: 7, hatY: -4 },
      { y: 13, hatY: -5 },
    ].map((fall): SnowmanFrame => {
      return { ...fall, ms: 65, eyes: "shut", arms: "up" };
    }),
    { ms: 65, y: 17, hatY: -7, arms: "off", present: UNDERGROUND },
    {
      ms: 80,
      isGone: true,
      present: UNDERGROUND,
      front: [
        { rows: SANTA_HAT, left: -1, top: 11 },
        ...getSpecks({ left: -3, right: 15, top: 13 }),
      ],
    },
  ];
}

/** It wobbles until the head rolls off, and the rest crumbles into a heap under the hat. */
export function getFallApartFrames(): SnowmanFrame[] {
  const arms = [
    { rows: ["ttt"], left: -5, top: 14 },
    { rows: ["ttt"], left: 15, top: 14 },
  ];

  return [
    ...[1, -1, 1, -1].map((headX): SnowmanFrame => {
      return { ms: 90, headX, eyes: "shut" };
    }),
    { ms: 90, headX: 2 },
    { ms: 200, headX: 2, eyesY: 1 },
    ...[
      { ms: 70, left: 5, top: 3, hatY: -3 },
      { ms: 70, left: 10, top: 4, hatY: -4 },
      { ms: 70, left: 15, top: 7, hatY: -1 },
      { ms: 70, left: 19, top: 9, hatY: 3 },
      { ms: 90, left: 23, top: 8, hatY: 5 },
      { ms: 80, left: 27, top: 9, hatY: 4 },
    ].map(({ ms, left, top, hatY }, step): SnowmanFrame => {
      return {
        ms,
        hatY,
        isHeadGone: true,
        front: getRollingBall({ rows: HEAD_BALL, left, top, step }),
      };
    }),
    ...[
      { ms: 80, heap: HIGH_HEAP, heapLeft: -1, heapTop: 7, hatTop: 3 },
      { ms: 90, heap: LOW_HEAP, heapLeft: 0, heapTop: 11, hatTop: 6 },
      { ms: 500, heap: LOW_HEAP, heapLeft: 0, heapTop: 11, hatTop: 7 },
    ].map(({ ms, heap, heapLeft, heapTop, hatTop }, index): SnowmanFrame => {
      return {
        ms,
        isGone: true,
        present: { y: 1 },
        front: [
          { rows: heap, left: heapLeft, top: heapTop },
          { rows: SANTA_HAT, left: -1, top: hatTop },
          ...getRollingBall({
            rows: HEAD_BALL,
            left: [30, 32, 33][index] ?? 33,
            top: 9,
            step: 6 + index,
          }),
          ...arms,
        ],
      };
    }),
    ...[1, 3, 5, 8].map((sunk): SnowmanFrame => {
      return {
        ms: 90,
        isGone: true,
        present: { y: 1 + sunk },
        front: [
          { rows: LOW_HEAP, left: 0, top: 11 + sunk },
          { rows: SANTA_HAT, left: -1, top: 7 + sunk },
          ...getRollingBall({
            rows: HEAD_BALL,
            left: 33,
            top: 9 + sunk,
            step: 8,
          }),
        ],
      };
    }),
  ];
}

/** A balloon comes up. It holds on, and floats away over the top of the page. */
export function getBalloonFrames(): SnowmanFrame[] {
  return [
    ...[22, 16, 10, 5, 1, 0].map((sunk): SnowmanFrame => {
      return {
        ms: 65,
        eyesX: 1,
        arms: sunk < 6 ? "right-up" : "down",
        back: getBalloonAt({ x: 0, y: sunk }),
      };
    }),
    {
      ms: 260,
      eyesX: 1,
      eyesY: -1,
      arms: "right-up",
      back: getBalloonAt({ x: 0, y: 0 }),
    },
    {
      ms: 110,
      eyes: "shut",
      arms: "right-up",
      back: getBalloonAt({ x: 0, y: 0 }),
    },
    ...[
      { x: 0, y: -1 },
      { x: 0, y: 0 },
      { x: 0, y: -1 },
      { x: 1, y: -3 },
      { x: 1, y: -5 },
      { x: 2, y: -8 },
      { x: 2, y: -11 },
      { x: 1, y: -14 },
      { x: 1, y: -18 },
      { x: 0, y: -22 },
      { x: 0, y: -26 },
      { x: -1, y: -30 },
      { x: -1, y: -34 },
      { x: 0, y: -38 },
      { x: 0, y: -42 },
      { x: 1, y: -47 },
      { x: 1, y: -52 },
    ].map((position, step): SnowmanFrame => {
      return {
        ...position,
        ms: step < 4 ? 90 : 80,
        eyesY: step > 3 ? 1 : 0,
        scarfX: step % 2,
        // the free hand waves on the way up
        arms: step > 5 && step % 4 < 2 ? "up" : "right-up",
        back: getBalloonAt(position),
      };
    }),
  ];
}

/** The wind takes the hat, then blows it away flake by flake, and the present after it. */
export function getBlowAwayFrames(): SnowmanFrame[] {
  const leaning = { headX: 1, arms: "right-up" } as const;

  return [
    { ms: 80, eyesX: -1, back: getGustAt(0) },
    { ms: 200, eyesX: -1, scarfX: 1, back: getGustAt(1) },
    ...[0, 1, 2, 3].map((step): SnowmanFrame => {
      return {
        ...leaning,
        ms: 80,
        scarfX: 1 + (step % 2),
        eyes: "shut",
        back: getGustAt(step + 2),
      };
    }),
    ...[
      { hatX: 3, hatY: -3 },
      { hatX: 8, hatY: -7 },
      { hatX: 14, hatY: -10 },
    ].map((hat, step): SnowmanFrame => {
      return {
        ...leaning,
        ...hat,
        ms: 70,
        scarfX: 1 + (step % 2),
        eyesX: 1,
        eyesY: -1,
        back: getGustAt(step + 6),
      };
    }),
    ...[
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 4, y: -1 },
      { x: 9, y: -3 },
      { x: 16, y: -6 },
      { x: 24, y: -9 },
      { x: 33, y: -12 },
      { x: 43, y: -15 },
      { x: 54, y: -18 },
      { x: 66, y: -21 },
      { x: 78, y: -24 },
    ].map((present, step): SnowmanFrame => {
      return {
        ms: 75,
        isGone: true,
        present,
        back: step < 9 ? getGustAt(step + 9) : [],
        front: [
          ...getScatteredSnowman(0.5 + step * 2.6),
          {
            rows: SANTA_HAT,
            left: 20 + step * 5,
            top: -13 + (step % 2) - step,
          },
        ],
      };
    }),
  ];
}

/** A box comes up around it. It ducks inside, the lid drops on, and the box sinks away. */
export function getBackInBoxFrames(): SnowmanFrame[] {
  const box = { rows: GIFT_BOX, left: -1, top: 7 };
  const inBox = { arms: "off", front: [box] } satisfies Partial<SnowmanFrame>;
  const getShutBox = ({ sunk, lidTop }: { sunk: number; lidTop: number }) => {
    return [
      { ...box, top: box.top + sunk },
      { rows: GIFT_BOX_LID, left: -2, top: lidTop },
    ];
  };

  return [
    ...[7, 4, 1, 0].map((sunk): SnowmanFrame => {
      return {
        ms: 65,
        eyesY: 1,
        arms: sunk < 3 ? "off" : "up",
        front: [{ ...box, top: box.top + sunk }],
      };
    }),
    { ...inBox, ms: 250, eyesX: -1 },
    { ...inBox, ms: 250, eyesX: 1 },
    { ...inBox, ms: 110, eyes: "shut" },
    { ...inBox, ms: 65, y: 2 },
    ...[
      { y: 5, lidTop: -14 },
      { y: 9, lidTop: -6 },
    ].map(({ y, lidTop }): SnowmanFrame => {
      return {
        ms: 65,
        y,
        arms: "off",
        present: { y: 1 },
        front: getShutBox({ sunk: 0, lidTop }),
      };
    }),
    ...[
      { ms: 70, sunk: 0, lidTop: 0 },
      { ms: 90, sunk: 0, lidTop: 4 },
      { ms: 260, sunk: 0, lidTop: 3 },
      { ms: 80, sunk: -2, lidTop: 1 },
      { ms: 70, sunk: 2, lidTop: 5 },
      { ms: 70, sunk: 6, lidTop: 9 },
      { ms: 70, sunk: 11, lidTop: 14 },
    ].map(({ ms, sunk, lidTop }): SnowmanFrame => {
      return {
        ms,
        isGone: true,
        present: { y: 1 + sunk },
        front: getShutBox({ sunk, lidTop }),
      };
    }),
  ];
}

/** The balloon on its string, for a snowman moved by `x` and `y`. */
function getBalloonAt({ x, y }: { x: number; y: number }): PixelsProps[] {
  return [
    { rows: BALLOON, left: x + 10, top: y - 16 },
    { rows: BALLOON_STRING, left: x + 14, top: y - 7 },
  ];
}

/** Streaks of wind, each at its own speed. */
function getGustAt(step: number): PixelsProps[] {
  return [
    { rows: ["eeeeee"], left: -16 + ((step * 9) % 50), top: 2 },
    { rows: ["eeee"], left: -10 + ((step * 11) % 52), top: 7 },
    { rows: ["eeeee"], left: -17 + ((step * 10 + 14) % 54), top: 11 },
    { rows: ["eee"], left: -14 + ((step * 12 + 22) % 50), top: -3 },
  ];
}

/**
 * The snowman without its hat, `reach` columns of it blown apart from the left. A pixel comes
 * off once the wind has reached it, a little sooner near the ground, and is carried up and to
 * the right. The farther they get, the fewer are left.
 */
function getScatteredSnowman(reach: number): PixelsProps[] {
  return WINDSWEPT_PARTS.flatMap(({ rows, left, top }) => {
    return rows.flatMap((row, rowIndex) => {
      return Array.from(row.matchAll(/[a-z]/g), ({ 0: letter, index }) => {
        return { letter, x: left + index, y: top + rowIndex };
      });
    });
  })
    .filter(({ x, y }, index, pixels) => {
      // only the topmost of the pixels in one place
      return !pixels.slice(index + 1).some((other) => {
        return other.x === x && other.y === y;
      });
    })
    .flatMap(({ letter, x, y }): PixelsProps[] => {
      const flown = reach - (x + ((x * 7 + y * 13) % 5) - (14 - y) * 0.3);

      if (flown <= 0) return [{ rows: [letter], left: x, top: y }];
      if (flown >= 15 || (x * 3 + y * 5) % 4 >= getQuartersLeft(flown)) {
        return [];
      }

      return [
        {
          // white would not show against the page
          rows: [letter === "w" ? "s" : letter],
          left: Math.round(x + flown * 1.8),
          top: Math.round(y - flown * 0.7 + ((x + y) % 3)),
        },
      ];
    });
}

/** How many of every four pixels are still seen once they have `flown` that far. */
function getQuartersLeft(flown: number) {
  if (flown < 6) return 3;
  if (flown < 10) return 2;

  return 1;
}

/** How it stands in the wind, from the bottom layer to the top one. */
const WINDSWEPT_PARTS = [
  { rows: TORSO, left: 0, top: 8 },
  { rows: SCARF_END, left: 9, top: 9 },
  { rows: HEAD, left: 1, top: 3 },
  { rows: SHUT_EYES, left: 5, top: 5 },
  { rows: LEFT_ARM, left: -2, top: 9 },
  { rows: RIGHT_SHOULDER, left: 12, top: 9 },
  { rows: RAISED_FOREARM, left: 13, top: 7 },
];

const BALLOON = [
  "...rrrr...",
  "..rrrrrr..",
  ".rrwwrrrr.",
  ".rrwrrrrr.",
  ".rrrrrrrr.",
  ".rrrrrrrr.",
  "..rrrrrr..",
  "...rrrr...",
  "....rr....",
];

const BALLOON_STRING = Array.from({ length: 14 }, (_, index) => {
  return index % 6 < 3 ? "e." : ".e";
});
