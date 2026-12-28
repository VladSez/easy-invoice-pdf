import type { PixelsProps } from "./pixels";
import type { SnowmanFrame } from "./snowman-frame";
import { getPuddle } from "./snowman-props";

/** It hops and waves at someone beside it: on the right for 1, on the left for -1. */
export function getGreetingFrames(side: 1 | -1): SnowmanFrame[] {
  const pose = { headX: side, eyesX: side };

  return [
    { ...pose, ms: 90, y: -2, hatY: -1 },
    ...[0, 1, 2, 3, 4, 5, 6].map((wave): SnowmanFrame => {
      return {
        ...pose,
        ms: 140,
        arms: "right-up",
        isHandStraight: wave % 2 === 1,
      };
    }),
    { ...pose, ms: 200, eyes: "shut" },
  ];
}

/** It enjoys a cocoa too much, starts to melt, throws the mug away and shivers back into shape. */
export function getCocoaFrames(): SnowmanFrame[] {
  return [
    ...[12, 8, 5, 3].map((top): SnowmanFrame => {
      return {
        ms: 80,
        eyesX: 1,
        arms: top < 6 ? "right-up" : "down",
        front: [{ rows: MUG, left: 14, top }],
      };
    }),
    ...[0, 1, 2, 3].map((step): SnowmanFrame => {
      return {
        ms: 250,
        eyesX: 1,
        arms: "right-up",
        front: getSteamingMug({ top: 3, step }),
      };
    }),
    ...getSip({ melted: 0, isWarm: false }),
    ...[0, 1, 2].map((step): SnowmanFrame => {
      return {
        ms: 250,
        eyesX: 1,
        arms: "right-up",
        front: [...getRedCheeks(0), ...getSteamingMug({ top: 3, step })],
      };
    }),
    ...getSip({ melted: 0, isWarm: true }),
    ...[1, 2].map((melted): SnowmanFrame => {
      return {
        ms: 250,
        y: melted,
        arms: "right-up",
        back: [getPuddle(melted)],
        front: [
          ...getRedCheeks(melted),
          ...getSteamingMug({ top: 3 + melted, step: melted }),
        ],
      };
    }),
    ...getSip({ melted: 3, isWarm: true }),
    // it notices
    ...[
      { ms: 500, eyesY: 0, step: 0 },
      { ms: 400, eyesY: 1, step: 1 },
    ].map(({ ms, eyesY, step }): SnowmanFrame => {
      return {
        ms,
        y: 4,
        eyesY,
        arms: "right-up",
        back: [getPuddle(5)],
        front: [...getRedCheeks(4), ...getSteamingMug({ top: 7, step })],
      };
    }),
    ...[
      { ms: 110, hatY: -2, left: 17, top: 5 },
      { ms: 80, hatY: -1, left: 19, top: 7 },
      { ms: 80, hatY: -1, left: 21, top: 11 },
    ].map(({ ms, hatY, left, top }): SnowmanFrame => {
      return {
        ms,
        y: 3,
        hatY,
        arms: "up",
        back: [getPuddle(5)],
        front: [{ rows: MUG, left, top }],
      };
    }),
    ...[4, 3, 3, 2, 2, 1, 1, 0, 0].map((melted, index): SnowmanFrame => {
      return {
        ms: 110,
        y: melted,
        headX: index % 2 === 0 ? -1 : 1,
        eyes: "shut",
        back: [getPuddle(melted)],
      };
    }),
    { ms: 130, hatY: -1 },
  ];
}

/** It dances with a string of lights. They go out, and a tug brings them back. */
export function getLightsFrames(): SnowmanFrame[] {
  const watch = { eyesX: 1, arms: "right-up" } as const;

  return [
    ...[12, 7, 3].map((sunk): SnowmanFrame => {
      return { ms: 80, eyesX: 1, front: [getPole(sunk)] };
    }),
    { ms: 380, eyesX: 1, front: [getPole(0)] },
    {
      ...watch,
      ms: 120,
      y: -2,
      hatY: -1,
      front: getString({ lift: 2, isBulbLit: isOut }),
    },
    { ...watch, ms: 600, front: getString({ lift: 0, isBulbLit: isOut }) },
    { ...watch, ms: 90, front: getString({ lift: 0, isBulbLit: isLit }) },
    { ...watch, ms: 120, front: getString({ lift: 0, isBulbLit: isOut }) },
    { ...watch, ms: 500, front: getString({ lift: 0, isBulbLit: isLit }) },
    ...Array.from({ length: 12 }, (_, beat): SnowmanFrame => {
      const lift = beat % 2 === 0 ? 2 : 0;
      const isLeaning = beat % 4 < 2;

      return {
        ms: 230,
        y: -lift,
        headX: isLeaning ? 1 : 0,
        hatY: lift ? -1 : 0,
        scarfX: beat % 2,
        arms: isLeaning ? "up" : "right-up",
        front: getString({
          lift,
          isBulbLit: (bulb) => {
            return (bulb + beat) % 2 === 0;
          },
        }),
      };
    }),
    // three lights chase along the string
    ...Array.from({ length: 12 }, (_, step): SnowmanFrame => {
      return {
        ...watch,
        ms: 90,
        front: getString({
          lift: 0,
          isBulbLit: (bulb) => {
            return (bulb - step + 12) % BULB_COUNT < 3;
          },
        }),
      };
    }),
    { ...watch, ms: 500, front: getString({ lift: 0, isBulbLit: isLit }) },
    { ...watch, ms: 60, front: getString({ lift: 0, isBulbLit: isOut }) },
    { ...watch, ms: 60, front: getString({ lift: 0, isBulbLit: isLit }) },
    { ...watch, ms: 700, front: getString({ lift: 0, isBulbLit: isOut }) },
    {
      ...watch,
      ms: 130,
      eyes: "shut",
      front: getString({ lift: 0, isBulbLit: isOut }),
    },
    ...[2, 0, 2, 0].map((lift): SnowmanFrame => {
      return {
        ...watch,
        ms: 100,
        y: lift ? -1 : 0,
        front: getString({ lift, isBulbLit: isOut }),
      };
    }),
    {
      ms: 1200,
      arms: "right-up",
      front: getString({ lift: 0, isBulbLit: isLit }),
    },
    ...[0, 4, 9].map((sunk): SnowmanFrame => {
      return { ms: 80, eyesX: 1, front: [getPole(sunk)] };
    }),
  ];
}

/** It lights a rocket, which bursts, and the new year appears in the sky. */
export function getRocketFrames(): SnowmanFrame[] {
  const rocket = { rows: ROCKET, left: 26, top: 7 };
  const lookUp = { eyesX: 1, eyesY: -1 };
  const year = getYearInTheSky(getNewYear(new Date()));

  return [
    ...[13, 10, 8, 7].map((top): SnowmanFrame => {
      return { ms: 80, eyesX: 1, front: [{ ...rocket, top }] };
    }),
    // the fuse burns down
    ...[0, 1, 2, 3, 4].map((step): SnowmanFrame => {
      return {
        ms: 130,
        eyesX: 1,
        arms: "right-up",
        front: [
          rocket,
          {
            rows: [step % 2 === 0 ? "o" : "y"],
            left: step > 2 ? 28 : 29,
            top: 13,
          },
          { rows: ["t"], left: 28, top: 12 },
        ],
      };
    }),
    {
      ms: 410,
      x: -1,
      eyesX: 1,
      eyes: "shut",
      arms: "up",
      front: [rocket, { rows: ["yoy"], left: 26, top: 14 }],
    },
    ...[4, 0, -5, -10, -15, -19].map((top, index): SnowmanFrame => {
      return {
        ms: 70,
        eyesX: 1,
        eyesY: index > 1 ? -1 : 0,
        front: [
          { ...rocket, top },
          { rows: ["y"], left: 27, top: top + 8 },
          { rows: ["o"], left: index % 2 === 0 ? 26 : 28, top: top + 10 },
          { rows: ["e"], left: 27, top: top + 13 },
        ],
      };
    }),
    ...[1, 3, 5, 7, 8, 9].map((size): SnowmanFrame => {
      return {
        ...lookUp,
        ms: 80,
        arms: size > 3 ? "up" : "down",
        front: getBurst({ size, fallen: 0 }),
      };
    }),
    ...[1, 3, 5].map((fallen): SnowmanFrame => {
      return {
        ...lookUp,
        ms: 110,
        arms: "up",
        front: getBurst({ size: 10, fallen }),
      };
    }),
    // digit by digit
    ...[1, 2, 3].map((count): SnowmanFrame => {
      return { ...lookUp, ms: 120, arms: "up", front: year.slice(0, count) };
    }),
    ...[0, 1, 2, 3, 4, 5].flatMap((hop): SnowmanFrame[] => {
      const isUp = hop % 2 === 0;
      const front = [
        ...year,
        ...YEAR_SPARKS.filter((_, index) => {
          return index % 2 !== hop % 2;
        }),
      ];

      return [
        { ...lookUp, ms: 110, y: isUp ? -1 : 0, arms: "up", front },
        {
          ...lookUp,
          ms: 170,
          y: isUp ? -3 : 0,
          hatY: isUp ? -1 : 0,
          arms: "up",
          front,
        },
      ];
    }),
    { ...lookUp, ms: 1300, front: year },
    ...[1, 4, 8].map((fallen): SnowmanFrame => {
      return {
        ...lookUp,
        ms: 110,
        front: [
          { rows: ["r.r.r"], left: 20, top: -18 + fallen },
          { rows: ["r.r"], left: 28, top: -17 + fallen },
          { rows: ["r"], left: 34, top: -18 + fallen },
        ],
      };
    }),
  ];
}

/** It puts on skates, glides along the preview, spins and jumps back home. */
export function getSkateFrames(): SnowmanFrame[] {
  return [
    { ms: 100, y: 1, hatY: -1 },
    getSkatingFrame({ ms: 400, eyesY: 1 }),
    getSkatingFrame({ ms: 300, eyesX: 1 }),
    ...[1, 2, 4, 6, 8, 10, 13, 16, 19, 21, 23, 25].map((x, index) => {
      return getSkatingFrame({
        ms: 75,
        x,
        eyesX: 1,
        scarfX: index % 2,
        arms: index % 4 < 2 ? "up" : "left-up",
        front:
          index > 2
            ? [
                { rows: ["s"], left: x - 2, top: 14 },
                { rows: ["s"], left: x - 4, top: 13 },
              ]
            : [],
      });
    }),
    // the spin: from the front, from the back, and both again the other way round
    ...Array.from({ length: 14 }, (_, index) => {
      const x = 26 + Math.min(index, 4);
      const isFromBehind = index % 2 === 1;

      return getSkatingFrame({
        ms: index < 4 || index > 11 ? 90 : 60,
        x,
        arms: "up",
        isFromBehind,
        isMirrored: index % 4 > 1,
        front: [{ rows: ["s"], left: isFromBehind ? x - 2 : x + 13, top: 14 }],
      });
    }),
    // dizzy
    getSkatingFrame({ ms: 500, x: 30, headX: 1, eyes: "shut" }),
    getSkatingFrame({ ms: 300, x: 30, isMirrored: true }),
    ...[28, 26, 23, 20, 17].map((x) => {
      return getSkatingFrame({
        ms: 70,
        x,
        arms: "up",
        isMirrored: true,
        front: [{ rows: ["s"], left: x + 14, top: 14 }],
      });
    }),
    ...[
      { x: 14, y: -5, isMirrored: true },
      { x: 10, y: -8, isMirrored: true, isFromBehind: true },
      { x: 6, y: -8 },
      { x: 3, y: -5 },
    ].map((jump) => {
      return getSkatingFrame({ ...jump, ms: 80, hatY: -1, arms: "up" });
    }),
    getSkatingFrame({
      ms: 130,
      x: 1,
      y: 0,
      hatY: 1,
      eyes: "covered",
      front: [
        { rows: ["s"], left: -3, top: 13 },
        { rows: ["s"], left: 16, top: 13 },
      ],
    }),
    getSkatingFrame({ ms: 400, arms: "up" }),
    { ms: 80, y: -2, arms: "up" },
    { ms: 80, y: -1, arms: "up" },
  ];
}

function isLit() {
  return true;
}

function isOut() {
  return false;
}

interface SteamingMugOptions {
  /** The row of the mug, in the raised right hand. */
  top: number;
  /** The steam curls one way in even steps, the other way in odd ones. */
  step: number;
}

function getSteamingMug({ top, step }: SteamingMugOptions): PixelsProps[] {
  const curl = step % 2;

  return [
    { rows: MUG, left: 14, top },
    { rows: ["e"], left: 15 + curl, top: top - 2 },
    { rows: ["e"], left: 17 - curl, top: top - 4 },
  ];
}

interface SipOptions {
  /** How many rows of it have melted. */
  melted: number;
  /** Whether its cheeks are red already. */
  isWarm: boolean;
}

function getSip({ melted, isWarm }: SipOptions): SnowmanFrame[] {
  const cheeks = isWarm ? getRedCheeks(melted) : [];
  const pose: Omit<SnowmanFrame, "ms"> = {
    y: melted,
    arms: "right-up",
    back: [getPuddle(melted)],
  };
  const lift: SnowmanFrame = {
    ...pose,
    ms: 110,
    front: [...cheeks, { rows: MUG, left: 12, top: 4 + melted }],
  };

  return [
    lift,
    {
      ...pose,
      ms: 650,
      eyes: "shut",
      front: [...cheeks, { rows: MUG, left: 10, top: 5 + melted }],
    },
    lift,
  ];
}

function getRedCheeks(melted: number): PixelsProps[] {
  return [
    { rows: ["r"], left: 3, top: 7 + melted },
    { rows: ["r"], left: 9, top: 7 + melted },
  ];
}

/** The pole that holds the other end of the string, `sunk` rows of it behind the preview. */
function getPole(sunk: number): PixelsProps {
  return { rows: POLE, left: STRING_END, top: 2 + sunk };
}

interface StringOptions {
  /** How far up the snowman's hand has lifted its end. */
  lift: number;
  isBulbLit: (bulb: number) => boolean;
}

/** The string of lights sagging between the raised right hand and the pole. */
function getString({ lift, isBulbLit }: StringOptions): PixelsProps[] {
  const length = STRING_END - STRING_START;
  const getTop = (left: number) => {
    const progress = (left - STRING_START) / length;
    const sag = 4 * (1 - (2 * progress - 1) ** 2);

    return Math.round(6 - lift + progress * (lift - 4) + sag);
  };

  return [
    getPole(0),
    ...Array.from({ length }, (_, index) => {
      const left = STRING_START + index;

      return { rows: ["e"], left, top: getTop(left) };
    }),
    ...Array.from({ length: BULB_COUNT }, (_, bulb) => {
      const left = STRING_START + 1 + bulb * 4;
      const color = isBulbLit(bulb) ? "rogb".charAt(bulb % 4) : "s";

      return {
        rows: [color.repeat(2), color.repeat(2)],
        left,
        top: getTop(left) + 1,
      };
    }),
  ];
}

interface BurstOptions {
  /** How far out the sparks are. */
  size: number;
  /** How far they have come down since. */
  fallen: number;
}

/** The rocket's sparks, in eight directions. */
function getBurst({ size, fallen }: BurstOptions): PixelsProps[] {
  return BURST_RAYS.flatMap(({ x, y }, index) => {
    const reach = x !== 0 && y !== 0 ? size * 0.75 : size;
    const color = "robg".charAt(index % 4);

    return [reach, reach - 2]
      .filter((distance) => {
        return distance > 0;
      })
      .map((distance) => {
        return {
          // the green ones burn out first
          rows: [fallen > 0 && color === "g" ? "o" : color],
          left: Math.round(27 + x * distance),
          top: Math.round(-18 + y * distance + fallen),
        };
      });
  });
}

function getYearInTheSky(year: number): PixelsProps[] {
  return Array.from(String(year), (digit, index) => {
    return {
      rows: DIGITS[Number(digit)] ?? [],
      left: 19 + index * 4,
      top: -19,
    };
  });
}

/** On December 31 the year about to begin, in January the one that has. */
function getNewYear(date: Date) {
  return date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
}

/** The frame with the skates on, which lift it by a pixel. */
function getSkatingFrame({
  x = 0,
  y = -1,
  front = [],
  ...frame
}: SnowmanFrame) {
  const blades = { rows: ["s........s"], left: x + 1, top: 14 + y };

  return { ...frame, x, y, front: [blades, ...front] };
}

const MUG = [".tttt..", "srrrrss", "srwwr.s", "srrrrss", ".ssss.."];

const POLE = Array.from({ length: 13 }, () => {
  return "t";
});

/** The columns of the raised hand and of the pole. */
const STRING_START = 15;
const STRING_END = 40;

const BULB_COUNT = 6;

const ROCKET = [".r.", "rrr", "bwb", "bwb", "rbr", ".t.", ".t.", ".t."];

const BURST_RAYS = [
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
];

/** Sparks around the year, taking turns. */
const YEAR_SPARKS = [
  { left: 16, top: -22 },
  { left: 35, top: -17 },
  { left: 21, top: -13 },
  { left: 31, top: -23 },
].map((position) => {
  return { rows: [".o.", "ooo", ".o."], ...position };
});

/** The digits 0 to 9. */
const DIGITS = [
  ["rrr", "r.r", "r.r", "r.r", "rrr"],
  [".r.", "rr.", ".r.", ".r.", "rrr"],
  ["rrr", "..r", "rrr", "r..", "rrr"],
  ["rrr", "..r", "rrr", "..r", "rrr"],
  ["r.r", "r.r", "rrr", "..r", "..r"],
  ["rrr", "r..", "rrr", "..r", "rrr"],
  ["rrr", "r..", "rrr", "r.r", "rrr"],
  ["rrr", "..r", "..r", ".r.", ".r."],
  ["rrr", "r.r", "rrr", "r.r", "rrr"],
  ["rrr", "r.r", "rrr", "..r", "rrr"],
];
