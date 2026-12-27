import type { PixelsProps } from "./pixels";
import type { SnowmanFrame } from "./snowman-frame";
import {
  BIG_SNOWBALL,
  CARROT,
  PENGUIN,
  RABBIT,
  SNOWBALL,
  TINY_SNOWMAN,
  TINY_SNOWMAN_LEFT,
  mirror,
} from "./snowman-props";

/** The tiny snowman from the present comes back for a wave and three high fives. */
export function getFriendFrames(): SnowmanFrame[] {
  const far = { rows: TINY_SNOWMAN_LEFT, left: 22, top: 5 };
  const near = { ...far, left: 17 };
  const leaving = { ...far, left: 23 };
  const highFive = [
    ...getHighFiveHops({ heights: [1, 3], hatY: -1, visitor: near }),
    {
      ms: 150,
      y: -4,
      hatY: -1,
      eyesX: 1,
      arms: "right-up",
      front: [
        { ...near, top: -3 },
        { rows: ["t", "t"], left: 16, top: 1 },
        { rows: ["y.y", "...", "y.y"], left: 14, top: -1 },
      ],
    },
    ...getHighFiveHops({ heights: [3, 1], hatY: 0, visitor: near }),
    { ms: 120, eyesX: 1, front: [near] },
  ] satisfies SnowmanFrame[];

  return [
    ...getEntrance(far),
    { ms: 500, eyesX: 1, front: [far] },
    ...getWaves({ count: 6, front: [far] }).map((frame, index) => {
      // it waves back
      const rows = index % 2 === 0 ? [".t", ".t"] : ["t.", ".t"];

      return { ...frame, front: [far, { rows, left: 20, top: 10 }] };
    }),
    ...getHops({ visitor: near, lefts: [20, 18, 17], from: 1 }),
    { ms: 250, eyesX: 1, arms: "right-up", front: [near] },
    ...highFive,
    ...highFive,
    ...highFive,
    { ms: 500, eyesX: 1, front: [near] },
    ...getHops({
      visitor: { ...leaving, rows: TINY_SNOWMAN },
      lefts: [19, 21, 23],
      from: -1,
    }),
    ...getWaves({ count: 4, front: [leaving] }),
    ...getExit(leaving),
  ];
}

/** A rabbit takes its carrot nose, thinks better of it and gives it back. */
export function getRabbitFrames(): SnowmanFrame[] {
  const rabbit = { rows: RABBIT, left: 15, top: 6 };
  const homeward = { ...rabbit, rows: mirror(RABBIT), left: 24 };
  const thief = [
    { ...rabbit, left: 19 },
    { rows: CARROT, left: 17, top: 10 },
  ];

  return [
    ...getEntrance({ ...rabbit, left: 25 }).map(lookAway),
    ...getHops({
      visitor: rabbit,
      lefts: [22, 19, 16],
      from: 1,
      landingMs: 150,
    }).map(lookAway),
    { ms: 500, eyesX: -1, front: [{ ...rabbit, left: 16 }] },
    ...[
      { left: 14, top: 3 },
      { left: 13, top: 0 },
      { left: 12, top: -2 },
    ].map((position): SnowmanFrame => {
      return { ms: 70, eyesX: -1, front: [{ ...rabbit, ...position }] };
    }),
    { ms: 350, eyesX: 1, front: [{ ...rabbit, left: 11, top: 2 }] },
    ...[
      { ms: 80, left: 14, top: 1 },
      { ms: 120, left: 17, top: 6 },
      { ms: 500, left: 19, top: 6 },
    ].map(({ ms, left, top }): SnowmanFrame => {
      return {
        ms,
        eyesX: 1,
        isNoseGone: true,
        front: [
          { ...rabbit, left, top },
          { rows: CARROT, left: left - 2, top: top + 4 },
        ],
      };
    }),
    { ms: 130, eyes: "shut", isNoseGone: true, front: thief },
    {
      ms: 120,
      y: -2,
      hatY: -2,
      eyesX: 1,
      arms: "up",
      isNoseGone: true,
      front: thief,
    },
    ...[0, 1, 0, 1, 0, 1].map((hop): SnowmanFrame => {
      return {
        ms: 150,
        eyesX: 1,
        arms: "up",
        isHandStraight: hop === 0,
        isNoseGone: true,
        front: [
          { ...rabbit, left: 19, top: 6 - hop },
          { rows: CARROT, left: 17, top: 10 - hop },
        ],
      };
    }),
    { ms: 700, eyesX: 1, eyesY: 1, isNoseGone: true, front: thief },
    ...[17, 15].map((left): SnowmanFrame => {
      return {
        ms: 150,
        eyesX: 1,
        isNoseGone: true,
        front: [
          { ...rabbit, left },
          { rows: CARROT, left: left - 2, top: 10 },
        ],
      };
    }),
    ...[
      { ms: 150, left: 14, top: 7 },
      { ms: 110, left: 10, top: 6 },
    ].map(({ ms, left, top }): SnowmanFrame => {
      return {
        ms,
        eyesX: 1,
        arms: "right-up",
        isNoseGone: true,
        front: [rabbit, { rows: CARROT, left, top }],
      };
    }),
    { ms: 500, eyesX: 1, front: [rabbit] },
    { ms: 130, eyes: "shut", front: [rabbit] },
    ...getHops({
      visitor: homeward,
      lefts: [18, 21, 24],
      from: -1,
      landingMs: 110,
    }).map((frame): SnowmanFrame => {
      return { ...frame, arms: "right-up" };
    }),
    ...getExit(homeward),
  ];
}

/** The snowman doesn't see the visitor coming. */
function lookAway(frame: SnowmanFrame): SnowmanFrame {
  return { ...frame, eyesX: -1 };
}

/** It hops onto a penguin that slides along on its belly, for a ride there and back. */
export function getPenguinFrames(): SnowmanFrame[] {
  const homeward = { rows: mirror(PENGUIN), left: 32, top: 10 };

  return [
    ...getEntrance(penguinAt(32)),
    { ms: 300, eyesX: 1, front: [penguinAt(32)] },
    ...getRange({ from: 30, to: 18, step: -2 }).map((left): SnowmanFrame => {
      return {
        ms: 55,
        eyesX: 1,
        front: [penguinAt(left), { rows: ["s"], left: left + 13, top: 14 }],
      };
    }),
    { ms: 450, eyesX: 1, front: [penguinAt(16)] },
    { ms: 130, eyesX: 1, eyes: "shut", front: [penguinAt(16)] },
    ...[
      { x: 2, y: -4, hatY: -2 },
      { x: 6, y: -8, hatY: -2 },
      { x: 10, y: -10, hatY: -1 },
      { x: 14, y: -8, hatY: -2 },
    ].map((jump): SnowmanFrame => {
      return {
        ...jump,
        ms: 75,
        eyesX: 1,
        arms: "up",
        front: [penguinAt(16)],
      };
    }),
    {
      ms: 130,
      x: 16,
      y: -4,
      hatY: 1,
      eyes: "covered",
      arms: "up",
      front: [penguinAt(16)],
    },
    ...getRange({ from: 18, to: 29, step: 1 }).map((x, index): SnowmanFrame => {
      return {
        ms: 55,
        x,
        y: -5,
        eyesX: 1,
        arms: "up",
        front: [
          penguinAt(x),
          { rows: ["s"], left: x - 2, top: 14 },
          { rows: ["s"], left: x - 4, top: 12 - (index % 2) },
        ],
      };
    }),
    { ms: 300, x: 30, y: -5, arms: "up", front: [penguinAt(30)] },
    ...getRange({ from: 29, to: 6, step: -1 }).map((x, index): SnowmanFrame => {
      return {
        ms: 55,
        x,
        y: -5,
        hatY: index % 3 === 0 ? -1 : 0,
        eyesX: -1,
        arms: "up",
        front: [
          penguinAt(x),
          { rows: ["s"], left: x + 13, top: 14 },
          { rows: ["s"], left: x + 15, top: 12 - (index % 2) },
        ],
      };
    }),
    ...[
      { x: 4, y: -8 },
      { x: 2, y: -7 },
      { x: 1, y: -3 },
    ].map((jump): SnowmanFrame => {
      return {
        ...jump,
        ms: 75,
        hatY: -1,
        arms: "up",
        front: [penguinAt(10)],
      };
    }),
    { ms: 120, hatY: 1, eyes: "covered", front: [penguinAt(14)] },
    ...getWaves({ count: 4, front: [penguinAt(16)] }),
    ...getRange({ from: 18, to: 30, step: 2 }).map((left): SnowmanFrame => {
      return {
        ms: 60,
        eyesX: 1,
        arms: "right-up",
        front: [
          { ...homeward, left },
          { rows: ["s"], left: left - 2, top: 14 },
        ],
      };
    }),
    ...getExit(homeward),
  ];
}

function penguinAt(left: number): Visitor {
  return { rows: PENGUIN, left, top: 10 };
}

/** The tiny snowman hits it in the face, and it answers with a much bigger snowball. */
export function getSnowballFightFrames(): SnowmanFrame[] {
  const rival = { rows: TINY_SNOWMAN_LEFT, left: 35, top: 5 };
  const rivalInHeap = { ...rival, rows: TINY_SNOWMAN_LEFT.slice(0, 5) };
  const heap = { rows: BIG_HEAP, left: 33, top: 9 };

  return [
    ...getEntrance(rival),
    ...[
      { ms: 350, left: 33, top: 10 },
      { ms: 100, left: 33, top: 6 },
      { ms: 65, left: 29, top: 2 },
      { ms: 65, left: 25, top: 0 },
      { ms: 65, left: 20, top: 1 },
      { ms: 65, left: 16, top: 3 },
    ].map(({ ms, left, top }): SnowmanFrame => {
      return {
        ms,
        eyesX: 1,
        front: [rival, { rows: ["ss", "ss"], left, top }],
      };
    }),
    {
      ms: 80,
      headX: -1,
      eyes: "shut",
      front: [
        rival,
        { rows: [".w.", "www", "www", ".w."], left: 7, top: 4 },
        { rows: ["s"], left: 13, top: 2 },
        { rows: ["s"], left: 13, top: 8 },
      ],
    },
    {
      ms: 700,
      eyes: "covered",
      front: [rival, { rows: ["swwws", "wwwww", "swwws"], left: 4, top: 4 }],
    },
    {
      ms: 90,
      headX: 1,
      eyes: "shut",
      front: [
        rival,
        { rows: ["s"], left: 13, top: 6 },
        { rows: ["s"], left: 2, top: 6 },
      ],
    },
    {
      ms: 90,
      headX: -1,
      eyes: "shut",
      front: [
        rival,
        { rows: ["s"], left: 15, top: 11 },
        { rows: ["s"], left: -1, top: 11 },
      ],
    },
    // the tiny one hops with joy
    ...[3, 5, 3, 5].map((top): SnowmanFrame => {
      return { ms: 120, eyesX: 1, front: [{ ...rival, top }] };
    }),
    {
      ms: 250,
      eyesX: 1,
      front: [rival, { rows: SNOWBALL, left: 14, top: 11 }],
    },
    {
      ms: 500,
      eyesX: 1,
      arms: "right-up",
      front: [rival, { rows: BIG_SNOWBALL, left: 13, top: 0 }],
    },
    {
      ms: 300,
      eyesX: 1,
      arms: "up",
      front: [rival, { rows: BIG_SNOWBALL, left: 12, top: -5 }],
    },
    ...[
      { left: 16, top: -11 },
      { left: 21, top: -14 },
      { left: 26, top: -13 },
      { left: 31, top: -8 },
      { left: 34, top: -2 },
    ].map((position): SnowmanFrame => {
      return {
        ms: 75,
        eyesX: 1,
        front: [rival, { rows: BIG_SNOWBALL, ...position }],
      };
    }),
    {
      ms: 100,
      eyesX: 1,
      front: [
        heap,
        { rows: ["s"], left: 31, top: 6 },
        { rows: ["s"], left: 44, top: 5 },
        { rows: ["s"], left: 38, top: 3 },
      ],
    },
    { ms: 800, eyesX: 1, front: [heap] },
    { ms: 130, eyesX: 1, eyes: "shut", front: [heap] },
    // it comes out of the heap, the hat first
    {
      ms: 200,
      eyesX: 1,
      front: [{ rows: TINY_SNOWMAN.slice(0, 2), left: 34, top: 7 }, heap],
    },
    { ms: 500, eyesX: 1, front: [rivalInHeap, heap] },
    ...getWaves({ count: 4, front: [rivalInHeap, heap] }).map(
      (frame, index) => {
        return {
          ...frame,
          ms: 150,
          front: [{ ...rivalInHeap, top: index % 2 === 0 ? 4 : 5 }, heap],
        };
      },
    ),
    ...[2, 4, 7].map((sunk): SnowmanFrame => {
      return {
        ms: 90,
        eyesX: 1,
        front: [
          { ...rivalInHeap, top: rivalInHeap.top + sunk },
          { ...heap, top: heap.top + sunk },
        ],
      };
    }),
  ];
}

type Visitor = Required<PixelsProps>;

/** A visitor comes up from behind the preview, watched by the snowman. */
function getEntrance(visitor: Visitor): SnowmanFrame[] {
  return [12, 7, 3, 0, -1, 0].map((y) => {
    return {
      ms: 70,
      eyesX: 1,
      front: [{ ...visitor, top: visitor.top + y }],
    };
  });
}

/** The visitor leaves the way it came, and the snowman waves after it. */
function getExit(visitor: Visitor): SnowmanFrame[] {
  return [-1, 2, 6, 11].map((y) => {
    return {
      ms: 70,
      eyesX: 1,
      arms: "right-up",
      front: [{ ...visitor, top: visitor.top + y }],
    };
  });
}

interface HopsOptions {
  visitor: Visitor;
  /** The columns it lands on, one hop each. */
  lefts: readonly number[];
  /** How many columns to the right of that it is in mid-air. */
  from: number;
  landingMs?: number;
}

/** The visitor hops along. */
function getHops({
  visitor,
  lefts,
  from,
  landingMs = 90,
}: HopsOptions): SnowmanFrame[] {
  return lefts.flatMap((left): SnowmanFrame[] => {
    return [
      {
        ms: 80,
        eyesX: 1,
        front: [{ ...visitor, left: left + from, top: visitor.top - 2 }],
      },
      { ms: landingMs, eyesX: 1, front: [{ ...visitor, left }] },
    ];
  });
}

interface HighFiveHopsOptions {
  /** How high the snowman is in each frame. The visitor jumps twice as high. */
  heights: readonly number[];
  hatY: number;
  visitor: Visitor;
}

function getHighFiveHops({
  heights,
  hatY,
  visitor,
}: HighFiveHopsOptions): SnowmanFrame[] {
  return heights.map((height) => {
    return {
      ms: 70,
      y: -height,
      hatY,
      eyesX: 1,
      arms: "right-up",
      front: [{ ...visitor, top: visitor.top - height * 2 }],
    };
  });
}

interface WavesOptions {
  count: number;
  /** What is drawn in front of the snowman meanwhile. */
  front: PixelsProps[];
}

/** The snowman waves with its right hand. */
function getWaves({ count, front }: WavesOptions): SnowmanFrame[] {
  return Array.from({ length: count }, (_, index) => {
    return {
      ms: 170,
      eyesX: 1,
      arms: "right-up",
      isHandStraight: index % 2 === 1,
      front,
    };
  });
}

interface RangeOptions {
  from: number;
  /** The last number. */
  to: number;
  step: number;
}

function getRange({ from, to, step }: RangeOptions) {
  return Array.from({ length: (to - from) / step + 1 }, (_, index) => {
    return from + index * step;
  });
}

/** What the big snowball leaves of the tiny snowman. */
const BIG_HEAP = [
  "...ssss...",
  ".sswwwwss.",
  "swwwwwwwws",
  "swwwwwwwws",
  "swwwwwwwws",
  "swwwwwwwws",
];
