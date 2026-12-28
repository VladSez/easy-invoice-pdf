import type { PixelsProps } from "./pixels";
import type { SnowmanFrame } from "./snowman-frame";
import { SANTA_HAT } from "./snowman-pixels";
import { HIGH_HEAP, LOW_HEAP, UNDERGROUND, getSpecks } from "./snowman-props";

/** The ways to come that take a vehicle. */

/** It races down on a sled, brakes too late, tumbles off and sees stars. */
export function getSledFrames(): SnowmanFrame[] {
  return [
    ...[
      { x: 46, y: -48 },
      { x: 46, y: -41 },
      { x: 44, y: -34 },
      { x: 40, y: -27 },
      { x: 36, y: -20 },
      { x: 32, y: -13 },
      { x: 28, y: -7 },
      { x: 24, y: -2 },
      { x: 20, y: 0 },
      { x: 16, y: 0 },
    ].map(({ x, y }, index): SnowmanFrame => {
      return {
        ms: 55,
        x,
        y: y - 4,
        isMirrored: true,
        scarfX: index % 2,
        hatY: -(index % 2),
        arms: "up",
        front: [
          getSledAt({ left: x - 2, sunk: y }),
          ...(y === 0
            ? getSpecks({ left: x + 15, right: x + 18, top: 13 })
            : []),
        ],
      };
    }),
    {
      ms: 70,
      x: 13,
      y: -4,
      isMirrored: true,
      eyes: "shut",
      arms: "up",
      front: [
        getSledAt({ left: 11 }),
        { rows: ["ss", "ss"], left: 7, top: 12 },
        { rows: ["s"], left: 5, top: 10 },
      ],
    },
    // head over heels, while the hat goes its own way
    ...[
      { x: 8, y: -8, quarterTurns: 1, hatX: 0, hatY: -5 },
      { x: 4, y: -11, quarterTurns: 2, hatX: -3, hatY: -5 },
      { x: 1, y: -10, quarterTurns: 3, hatX: -5, hatY: -9 },
      { x: -2, y: -6, quarterTurns: 0, hatX: -7, hatY: -16 },
    ].map((pose, index): SnowmanFrame => {
      return {
        ...pose,
        ms: 75,
        isMirrored: true,
        eyes: "shut",
        arms: "up",
        front: [getSledAt({ left: 12 + index })],
      };
    }),
    {
      ms: 90,
      x: -2,
      y: 2,
      hatX: 7,
      hatY: -21,
      eyes: "shut",
      front: [
        getSledAt({ left: 16 }),
        ...getSpecks({ left: -6, right: 14, top: 13 }),
      ],
    },
    {
      ms: 90,
      x: -1,
      hatX: 3,
      hatY: -13,
      eyes: "shut",
      front: [getSledAt({ left: 16 })],
    },
    { ms: 80, hatY: -6, eyes: "shut", front: [getSledAt({ left: 16 })] },
    { ms: 100, hatY: 1, eyes: "covered", front: [getSledAt({ left: 16 })] },
    // dizzy, while the sled sinks away
    ...Array.from({ length: 12 }, (_, step): SnowmanFrame => {
      return {
        ms: 80,
        headX: [0, 1, 1, 0, -1, -1][step % 6],
        eyes: "shut",
        front: [
          ...getStarsAt(step),
          getSledAt({ left: 16, sunk: Math.max(0, step - 7) * 2 }),
        ],
      };
    }),
    { ms: 110, headX: -1 },
    { ms: 110, headX: 1, eyes: "shut" },
    { ms: 400, arms: "right-up" },
  ];
}

/** A cannon comes up, the fuse burns, and it is shot into a heap of snow. */
export function getCannonFrames(): SnowmanFrame[] {
  const waiting = { isGone: true, present: UNDERGROUND } as const;
  const highHeap = { rows: HIGH_HEAP, left: -1, top: 7 };

  return [
    ...[11, 7, 3, 0].map((sunk): SnowmanFrame => {
      return { ...waiting, ms: 60, front: [getCannonAt({ sunk })] };
    }),
    { ...waiting, ms: 180, front: [getCannonAt({})] },
    ...[3, 2, 1, 0].map((left): SnowmanFrame => {
      return {
        ...waiting,
        ms: 100,
        front: [
          getCannonAt({}),
          { rows: ["o"], left: 34 + (left % 2), top: 6 - left },
          { rows: [left % 2 ? "y" : "r"], left: 35, top: 5 - left },
        ],
      };
    }),
    ...[1, 0, 1, 0].map((shake): SnowmanFrame => {
      return { ...waiting, ms: 50, front: [getCannonAt({ shake })] };
    }),
    ...[
      { x: 13, y: -6, quarterTurns: 0 },
      { x: 10, y: -13, quarterTurns: 3, hatY: -5 },
      { x: 7, y: -18, quarterTurns: 2, hatX: -3, hatY: -5 },
      { x: 4, y: -19, quarterTurns: 1, hatX: -1, hatY: -5 },
      { x: 2, y: -16, quarterTurns: 0, hatY: -9 },
      { x: 1, y: -11, quarterTurns: 3, hatY: -15 },
      { x: 0, y: -5, quarterTurns: 2, hatY: -22 },
    ].map((pose, index): SnowmanFrame => {
      return {
        ...pose,
        ms: 65,
        arms: "up",
        front: [
          getCannonAt({ shake: index < 2 ? 2 : 0 }),
          ...(index < 4
            ? [
                { rows: SMOKE, left: 15 - index, top: -2 - index * 2 },
                { rows: SMOKE, left: 19 + index, top: -4 - index * 3 },
              ]
            : []),
        ],
      };
    }),
    // only the hat is still in the air
    ...[0, 1, 2].map((step): SnowmanFrame => {
      return {
        ...waiting,
        ms: 75,
        front: [
          getCannonAt({ sunk: step * 3 }),
          highHeap,
          ...getSplashAt(step * 2),
          { rows: SANTA_HAT, left: -2, top: -27 + step * 3 },
        ],
      };
    }),
    ...[
      { ms: 160, left: -2, top: -16 },
      { ms: 70, left: -2, top: -8 },
      { ms: 80, left: -1, top: 3 },
      { ms: 240, left: -1, top: 2 },
    ].map(({ ms, left, top }): SnowmanFrame => {
      return {
        ...waiting,
        ms,
        front: [highHeap, { rows: SANTA_HAT, left, top }],
      };
    }),
    { ms: 70, y: 4, arms: "off", present: { y: 5 }, front: [highHeap] },
    {
      ms: 420,
      eyesX: 1,
      arms: "off",
      present: { y: 3 },
      front: [{ ...highHeap, top: 9 }],
    },
    {
      ms: 80,
      y: -4,
      arms: "up",
      front: [{ rows: LOW_HEAP, left: 0, top: 11 }, ...getSplashAt(1)],
    },
    {
      ms: 90,
      y: -5,
      hatY: -2,
      arms: "up",
      front: [{ rows: LOW_HEAP, left: 0, top: 13 }, ...getSplashAt(3)],
    },
    { ms: 80, y: 1, front: getSplashAt(5) },
    { ms: 110, hatY: 1, eyes: "covered" },
  ];
}

/** Santa's sleigh swoops over the header and drops it off. The hat follows. */
export function getSleighFrames(): SnowmanFrame[] {
  const waiting = { isGone: true, present: UNDERGROUND } as const;
  /** The hat is still on the sleigh. */
  const hatless = { hatY: -60 };
  const drop: Omit<SnowmanFrame, "ms">[] = [
    { y: -20, arms: "up" },
    { y: -18, quarterTurns: 1, arms: "up" },
    { y: -14, quarterTurns: 2, arms: "up" },
    { y: -9, quarterTurns: 3, arms: "up" },
    { y: -3, arms: "up" },
    { y: 3, arms: "off", eyes: "shut" },
    { y: -5, arms: "up" },
    { y: -6, arms: "up" },
    { y: 1 },
  ];

  return [
    ...Array.from({ length: 20 }, (_, step): SnowmanFrame => {
      const pose = drop[step - 11];

      return {
        ...(pose ? { ...hatless, ...pose } : waiting),
        ms: 60,
        back: getSleighAt(step),
      };
    }),
    ...[-29, -21, -13, -6].map((hatY): SnowmanFrame => {
      return { ms: 80, hatY, eyesX: -1, eyesY: -1 };
    }),
    { ms: 120, hatY: 1, eyes: "covered" },
    // it waves the sleigh off
    ...[0, 1, 0, 1, 0].map((wave): SnowmanFrame => {
      return {
        ms: 130,
        eyesX: -1,
        eyesY: -1,
        arms: wave ? "left-up" : "down",
      };
    }),
  ];
}

interface SledOptions {
  left: number;
  /** How far it is moved down from the ground. */
  sunk?: number;
}

function getSledAt({ left, sunk = 0 }: SledOptions): PixelsProps {
  return { rows: SLED, left, top: 11 + sunk };
}

/** Three stars circling above its head. */
function getStarsAt(step: number) {
  return [0, 4, 8].map((offset): PixelsProps => {
    const angle = ((step + offset) * Math.PI) / 6;

    return {
      rows: STAR,
      left: Math.round(4 + Math.cos(angle) * 10),
      top: Math.round(-4 + Math.sin(angle) * 3),
    };
  });
}

interface CannonOptions {
  /** How far it is moved to the right. */
  shake?: number;
  /** How far it is moved down. */
  sunk?: number;
}

function getCannonAt({ shake = 0, sunk = 0 }: CannonOptions): PixelsProps {
  return { rows: CANNON, left: 21 + shake, top: 3 + sunk };
}

/** Clumps of snow thrown up out of the heap. */
function getSplashAt(step: number) {
  return [
    { left: -3, top: 9 },
    { left: 0, top: 5 },
    { left: 6, top: 3 },
    { left: 12, top: 5 },
    { left: 15, top: 9 },
  ].map(({ left, top }): PixelsProps => {
    return {
      rows: ["ss", "ss"],
      left: Math.round(6 + (left - 6) * (1 + step * 0.25)),
      top: Math.round(top - step * 1.5 + step * step * 0.4),
    };
  });
}

/** From above the page down to the header and up again, in 20 steps. */
function getSleighAt(step: number): PixelsProps[] {
  const left = Math.round(28 - step * 3.6);
  const top = Math.round(-31 - 21 * ((step - 9.5) / 9.5) ** 2);

  return [
    { rows: step % 2 ? REINDEER : GALLOPING_REINDEER, left, top: top + 5 },
    { rows: ["eeeeeeee"], left: left + 9, top: top + 9 },
    { rows: SLEIGH, left: left + 16, top },
    ...[0, 1, 2, 3].map((spark): PixelsProps => {
      return {
        rows: [spark % 2 ? "y" : "o"],
        left: left + 34 + spark * 4 + (step % 2),
        top: top + 6 + ((spark * 5 + step) % 6),
      };
    }),
  ];
}

const SLED = [
  ".rrrrrrrrrrrrrrr",
  "e..e........e...",
  "e..e........e...",
  ".eeeeeeeeeeeeeee",
];

const STAR = [".o.", "oyo", ".o."];

const CANNON = [
  "..ee...........",
  ".ekkee.........",
  "ekkkkkee.......",
  ".ekkkkkkee.....",
  "..ekkkkkkkee...",
  "...eekkkkkkke..",
  "....tteekkkkke.",
  "...tyyteekkkke.",
  "..tyttytteekk..",
  "..tyttyttttt...",
  "...tyyt........",
  "....tt.........",
];

const SMOKE = [
  "..ssss..",
  ".swwwws.",
  "swwwwwws",
  "swwwwwws",
  ".swwwws.",
  "..ssss..",
];

const REINDEER = [
  "t.t.......",
  ".tt.......",
  "rttt......",
  ".ttttttttt",
  "...ttttttt",
  "...tttttt.",
  "...t.t.t.t",
  "..t..t..tt",
];

const GALLOPING_REINDEER = [
  ...REINDEER.slice(0, 6),
  "...t.t.t.t",
  "....t.t.t.",
];

const SLEIGH = [
  ".....rrr........",
  "....rrrrw.......",
  "....wwwww.......",
  "....sksks.......",
  "....swrws...tt..",
  "y...wwwww..tttt.",
  "yy.rrrrrrrtttttr",
  ".yrrrrrrrrrrrrrr",
  "..rrryyyyyyyyrrr",
  "...rrrrrrrrrrrr.",
  "...e.......e....",
  "eeeeeeeeeeeeeeee",
];
