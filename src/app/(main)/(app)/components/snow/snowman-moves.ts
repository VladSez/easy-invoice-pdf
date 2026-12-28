import type { PixelsProps } from "./pixels";
import {
  getGiftBoxFrames,
  getParachuteFrames,
  getPeekOutFrames,
  getSnowballsFrames,
  getSnowdriftFrames,
} from "./snowman-entrance-moves";
import {
  getBackInBoxFrames,
  getBalloonFrames,
  getBlowAwayFrames,
  getFallApartFrames,
  getWaveGoodbyeFrames,
} from "./snowman-exit-moves";
import type { SnowmanFrame } from "./snowman-frame";
import {
  OPEN_PRESENT,
  PRESENT,
  PRESENT_LEFT,
  PRESENT_LID,
  PRESENT_TOP,
} from "./snowman-pixels";
import {
  SNOWBALL,
  TINY_SNOWMAN_HEAD,
  getPuddle,
  getSpecks,
} from "./snowman-props";
import {
  getCannonFrames,
  getSledFrames,
  getSleighFrames,
} from "./snowman-ride-moves";
import {
  getCocoaFrames,
  getGreetingFrames,
  getLightsFrames,
  getRocketFrames,
  getSkateFrames,
} from "./snowman-solo-moves";
import {
  getFriendFrames,
  getPenguinFrames,
  getRabbitFrames,
  getSnowballFightFrames,
} from "./snowman-visitor-moves";

export type SnowmanMoveName = keyof typeof SNOWMAN_MOVES;

/** It follows a snowflake down onto its nose, blinks at it and shakes it off. */
function getSnowflakeFrames(): SnowmanFrame[] {
  const fall = [
    { left: 16, top: -13 },
    { left: 16, top: -11 },
    { left: 17, top: -9 },
    { left: 17, top: -7 },
    { left: 16, top: -5 },
    { left: 15, top: -3 },
    { left: 15, top: -1 },
    { left: 14, top: 1 },
    { left: 13, top: 2 },
    { left: 12, top: 3 },
    { left: 11, top: 4 },
  ];
  const onNose = getSnowflakeAt({ left: 10, top: 5 });

  return [
    ...fall.map((position, index) => {
      return {
        ms: 170,
        // it notices the flake a little late
        eyesX: index > 2 ? 1 : 0,
        eyesY: index > 2 && index < 9 ? -1 : 0,
        front: getSnowflakeAt(position),
      };
    }),
    { ms: 820, eyesX: 1, front: onNose },
    { ms: 130, eyesX: 1, eyes: "shut", front: onNose },
    { ms: 500, eyesX: 1, front: onNose },
    {
      ms: 110,
      headX: 1,
      eyesX: 1,
      front: getSnowflakeAt({ left: 11, top: 5 }),
    },
    {
      ms: 110,
      headX: -1,
      eyesX: 1,
      front: getSnowflakeAt({ left: 12, top: 4 }),
    },
    {
      ms: 110,
      headX: 1,
      eyesX: 1,
      front: getSnowflakeAt({ left: 14, top: 5 }),
    },
    { ms: 160, eyesX: 1, front: getSnowflakeAt({ left: 15, top: 8 }) },
    { ms: 160, eyesX: 1, front: getSnowflakeAt({ left: 16, top: 11 }) },
    { ms: 400, eyesX: 1, front: getSnowflakeAt({ left: 16, top: 13 }) },
  ];
}

/** It tosses a snowball twice; the third throw goes too high and lands on its own hat. */
function getSnowballFrames(): SnowmanFrame[] {
  const inHand = { left: 13, top: 3 };
  const toss = [1, -1, -2, -2, -1, 1, 3].map((top): SnowmanFrame => {
    return {
      ms: 80,
      eyesX: 1,
      arms: "right-up",
      front: getSnowballAt({ left: 13, top }),
    };
  });
  const highThrow = [
    { left: 13, top: -1 },
    { left: 12, top: -5 },
    { left: 11, top: -8 },
    { left: 10, top: -10 },
    { left: 9, top: -11 },
    { left: 8, top: -11 },
    { left: 7, top: -10 },
    { left: 6, top: -8 },
  ];
  const heap = { rows: SNOW_HEAP, left: 3, top: -2 };

  return [
    { ms: 250, eyesX: 1, front: getSnowballAt({ left: 14, top: 11 }) },
    { ms: 350, eyesX: 1, arms: "right-up", front: getSnowballAt(inHand) },
    ...toss,
    { ms: 200, eyesX: 1, arms: "right-up", front: getSnowballAt(inHand) },
    ...toss,
    { ms: 300, eyesX: 1, arms: "right-up", front: getSnowballAt(inHand) },
    ...highThrow.map(({ left, top }): SnowmanFrame => {
      return {
        ms: 75,
        eyesX: left > 9 ? 1 : 0,
        eyesY: -1,
        arms: left > 10 ? "right-up" : "down",
        front: getSnowballAt({ left, top }),
      };
    }),
    { ms: 75, eyes: "shut", front: getSnowballAt({ left: 5, top: -4 }) },
    // it breaks up, and pushes the hat down over the eyes
    {
      ms: 80,
      hatY: 1,
      eyes: "covered",
      front: [heap, ...getSpecks({ left: -2, right: 14, top: -3 })],
    },
    {
      ms: 900,
      hatY: 1,
      eyes: "covered",
      front: [heap, ...getSpecks({ left: -3, right: 15, top: 14 })],
    },
    { ms: 90, headX: -1, hatY: 1, eyes: "covered", front: [heap] },
    {
      ms: 90,
      headX: 1,
      eyes: "shut",
      front: getSpecks({ left: -2, right: 13, top: 0 }),
    },
    {
      ms: 90,
      headX: -1,
      eyes: "shut",
      front: getSpecks({ left: -4, right: 15, top: 5 }),
    },
    {
      ms: 90,
      headX: 1,
      eyes: "shut",
      front: getSpecks({ left: -5, right: 16, top: 10 }),
    },
    { ms: 300, front: getSpecks({ left: -5, right: 16, top: 14 }) },
  ];
}

/** Five hops in a flurry of snow, with the invoice held up. */
function getCheerFrames(): SnowmanFrame[] {
  const hop = [
    { y: -1, ms: 65 },
    { y: -3, ms: 65 },
    { y: -4, ms: 130 },
    { y: -3, ms: 65 },
    { y: -1, ms: 65 },
    { y: 0, ms: 130 },
  ];
  const hops = [...hop, ...hop, ...hop, ...hop, ...hop];

  return [
    { ms: 110, hatY: 1, eyes: "covered" },
    ...hops.map(({ y, ms }, index): SnowmanFrame => {
      const isComingDown = index % hop.length === 3 || index % hop.length === 4;

      return {
        ms,
        y,
        arms: "up",
        hatY: isComingDown ? -1 : 0,
        front: getInvoicePageAt(y - 2),
        back: FLURRY.map(({ left, top }) => {
          return { rows: ["i"], left, top: top + index };
        }),
      };
    }),
    { ms: 1500, arms: "right-up", front: getInvoicePageAt(-2) },
    { ms: 130, arms: "right-up", eyes: "shut", front: getInvoicePageAt(-2) },
    { ms: 900, arms: "right-up", front: getInvoicePageAt(-2) },
    { ms: 90, front: getInvoicePageAt(3) },
    { ms: 90, front: getInvoicePageAt(9) },
  ];
}

/** It sinks into a puddle, the hat last. */
function getMeltFrames(): SnowmanFrame[] {
  return [
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((y): SnowmanFrame => {
      return {
        ms: 130,
        y,
        arms: y > 3 ? "off" : "down",
        back: [getPuddle(y)],
        front: y > 3 ? FALLEN_ARMS : [],
      };
    }),
    { ms: 500, y: 10, arms: "off", back: [getPuddle(10)] },
    ...[11, 13, 15, 17].map((y): SnowmanFrame => {
      return { ms: 110, y, arms: "off", back: [getPuddle(20 - y)] };
    }),
  ];
}

/** It jumps up out of the snow, and the hat lands a moment later. */
function getRebuildFrames(): SnowmanFrame[] {
  return [
    ...[12, 8, 4, 1].map((y): SnowmanFrame => {
      return {
        ms: 80,
        y,
        arms: y > 3 ? "off" : "down",
        back: [getPuddle(Math.min(y, 10))],
      };
    }),
    { ms: 80, y: -2, arms: "up", hatY: -1 },
    { ms: 80, y: -3, arms: "up", hatY: -2 },
    { ms: 80, y: -1, hatY: -2 },
    { ms: 110, hatY: 1, eyes: "covered" },
  ];
}

/** It lifts the lid of its present a little, shuts it again and looks around innocently. */
function getPeekFrames(): SnowmanFrame[] {
  const onGround = PRESENT_TOP + 1;
  const wrapped = getPresentAt({ left: PRESENT_LEFT, top: onGround });
  const held = getPresentAt({ left: PRESENT_LEFT, top: PRESENT_TOP });
  const look = { headX: -1, eyesX: -1, eyesY: 1 };
  /** Light shines out from under the lid. */
  const getLifted = (lift: number): PixelsProps[] => {
    return [
      { ...OPEN_PRESENT_AT_HAND, top: OPEN_PRESENT_AT_HAND.top + 1 },
      { rows: ["yyyyy"], left: -7, top: 10 },
      ...(lift > 1 ? [{ rows: ["y.w.y"], left: -7, top: 9 }] : []),
      { rows: PRESENT_LID, left: PRESENT_LEFT, top: onGround - lift },
    ];
  };
  const sparkle = [0, 1, 2, 3].map((index): SnowmanFrame => {
    return {
      ms: 170,
      ...look,
      front: [
        ...getLifted(2),
        { rows: ["y"], left: index > 1 ? -11 : -10, top: 9 - index * 2 },
        { rows: ["i"], left: -11, top: 5 - index },
        { rows: ["y"], left: -5, top: 4 - index * 2 },
        { rows: ["r"], left: PRESENT_LEFT, top: 3 - index },
      ],
    };
  });

  return [
    { ms: 500, eyesX: 1, front: held },
    { ms: 400, eyesX: -1, front: held },
    { ms: 200, ...look, front: wrapped },
    { ms: 250, ...look, front: getLifted(1) },
    { ms: 200, ...look, front: getLifted(2) },
    ...sparkle,
    ...sparkle,
    { ms: 60, ...look, front: getLifted(1) },
    { ms: 110, y: -1, hatY: -1, front: wrapped },
    { ms: 300, front: wrapped },
    { ms: 550, eyesX: 1, front: held },
    { ms: 550, eyesX: -1, front: held },
    { ms: 500, eyesX: 1, eyesY: -1, front: held },
    { ms: 130, eyes: "shut", front: held },
  ];
}

/** Its present grows legs and sneaks off behind its back. It hops after it and carries it home. */
function getRunawayFrames(): SnowmanFrame[] {
  const start = { left: PRESENT_LEFT, top: PRESENT_TOP };
  const escape = [-6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
  const throwOver = [
    { left: 13, top: 1 },
    { left: 10, top: -7 },
    { left: 4, top: -11 },
    { left: -3, top: -9 },
    { left: -7, top: -2 },
    { left: -9, top: 3 },
  ];

  return [
    { ms: 500, eyesX: 1, front: getPresentAt(start) },
    { ms: 120, eyesX: 1, front: getPresentAt({ ...start, top: 8 }) },
    {
      ms: 350,
      eyesX: 1,
      back: getWalkingPresent({ left: PRESENT_LEFT, step: 0 }),
    },
    ...escape.map((left, step): SnowmanFrame => {
      return {
        ms: 110,
        // it looks the wrong way for most of it
        eyesX: left > 12 ? 1 : -1,
        eyes: step === 8 ? "shut" : "open",
        back: getWalkingPresent({ left, step }),
      };
    }),
    { ms: 450, eyesX: -1, back: getWalkingPresent({ left: 20, step: 0 }) },
    {
      ms: 120,
      y: -2,
      hatY: -2,
      eyesX: 1,
      arms: "up",
      back: getWalkingPresent({ left: 21, step: 1 }),
    },
    {
      ms: 100,
      y: -1,
      hatY: -1,
      eyesX: 1,
      arms: "up",
      back: getWalkingPresent({ left: 22, step: 0 }),
    },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((x): SnowmanFrame => {
      const isInAir = x % 2 === 1;

      return {
        ms: 90,
        x,
        y: isInAir ? -2 : 0,
        hatY: isInAir ? -1 : 0,
        eyesX: 1,
        arms: "right-up",
        back: getWalkingPresent({
          left: Math.min(24, 22 + Math.floor(x / 2)),
          step: x,
        }),
      };
    }),
    { ms: 500, x: 9, eyesX: 1, back: getPresentAt({ left: 24, top: 6 }) },
    {
      ms: 130,
      x: 9,
      eyes: "shut",
      eyesX: 1,
      back: getPresentAt({ left: 24, top: 6 }),
    },
    ...[8, 7, 6, 5, 4, 3, 2, 1, 0].map((x): SnowmanFrame => {
      const y = x % 2 === 1 ? -1 : 0;

      return {
        ms: 140,
        x,
        y,
        eyesX: -1,
        front: getPresentAt({ left: x + 15, top: PRESENT_TOP + y }),
      };
    }),
    // over its head, back to the other hand
    ...throwOver.map((position): SnowmanFrame => {
      return {
        ms: 80,
        eyesX: position.left > 4 ? 1 : -1,
        eyesY: -1,
        arms: "up",
        front: getPresentAt(position),
      };
    }),
  ];
}

/** The present wiggles, and a tiny snowman on a spring jumps out of it and startles it. */
function getUnwrapFrames(): SnowmanFrame[] {
  const startled = [
    { ms: 60, x: 1, y: -2, hatY: -2, spring: 5, lid: { left: -10, top: -7 } },
    { ms: 70, x: 2, y: -4, hatY: -4, spring: 9, lid: { left: -12, top: -13 } },
    { ms: 90, x: 2, y: -4, hatY: -5, spring: 11, lid: { left: -13, top: -16 } },
    { ms: 80, x: 2, y: -2, hatY: -4, spring: 8, lid: { left: -14, top: -13 } },
    { ms: 80, x: 2, y: 0, hatY: -1, spring: 5, lid: { left: -15, top: -6 } },
  ];
  const lookUp = { eyesX: -1, eyesY: -1 };

  return [
    ...[-1, 1, -1, 1].map((shake): SnowmanFrame => {
      return {
        ms: 70,
        eyesX: -1,
        front: getPresentAt({ left: PRESENT_LEFT + shake, top: PRESENT_TOP }),
      };
    }),
    {
      ms: 60,
      front: [
        ...getJackInTheBox(1),
        { rows: PRESENT_LID, left: PRESENT_LEFT - 1, top: 0 },
      ],
    },
    ...startled.map(({ spring, lid, ...pose }): SnowmanFrame => {
      return {
        ...pose,
        arms: "right-up",
        front: [...getJackInTheBox(spring), { rows: PRESENT_LID, ...lid }],
      };
    }),
    { ms: 110, x: 2, hatY: 1, ...lookUp, front: getJackInTheBox(7) },
    ...[9, 8, 6, 5, 6, 8, 7, 6].map((spring): SnowmanFrame => {
      return { ms: 110, x: 2, ...lookUp, front: getJackInTheBox(spring) };
    }),
    { ms: 500, x: 2, ...lookUp, front: getJackInTheBox(7) },
    { ms: 130, x: 2, eyes: "shut", front: getJackInTheBox(7) },
    { ms: 300, x: 1, ...lookUp, front: getJackInTheBox(7) },
    { ms: 80, eyesX: -1, front: getJackInTheBox(4) },
    { ms: 80, eyesX: -1, front: getJackInTheBox(1) },
    {
      ms: 70,
      eyesX: -1,
      front: [
        { rows: TINY_SNOWMAN_HEAD.slice(0, 3), left: PRESENT_LEFT, top: 7 },
        OPEN_PRESENT_AT_HAND,
      ],
    },
    { ms: 250, eyesX: -1, front: [OPEN_PRESENT_AT_HAND] },
  ];
}

interface Position {
  left: number;
  top: number;
}

function getSnowflakeAt({ left, top }: Position): PixelsProps[] {
  return [{ rows: SNOWFLAKE, left, top }];
}

function getSnowballAt({ left, top }: Position): PixelsProps[] {
  return [{ rows: SNOWBALL, left, top }];
}

/** The invoice in its raised right hand, at the given row. */
function getInvoicePageAt(top: number): PixelsProps[] {
  return [{ rows: INVOICE_PAGE, left: 11, top }];
}

function getPresentAt({ left, top }: Position): PixelsProps[] {
  return [{ rows: PRESENT, left, top }];
}

interface WalkingPresentOptions {
  left: number;
  /** Counts its steps, as the legs take turns. */
  step: number;
}

function getWalkingPresent({
  left,
  step,
}: WalkingPresentOptions): PixelsProps[] {
  return [
    { rows: PRESENT, left, top: 5 },
    { rows: step % 2 === 0 ? LEGS_TOGETHER : LEGS_APART, left, top: 12 },
  ];
}

/** The tiny snowman, its spring stretched to the given number of rows. */
function getJackInTheBox(springHeight: number): PixelsProps[] {
  const spring = Array.from({ length: springHeight }, (_, index) => {
    return index % 2 === 0 ? "...ss.." : "..ss...";
  });

  return [
    { rows: spring, left: PRESENT_LEFT, top: 10 - springHeight },
    { rows: TINY_SNOWMAN_HEAD, left: PRESENT_LEFT, top: 4 - springHeight },
    OPEN_PRESENT_AT_HAND,
  ];
}

const SNOWFLAKE = [".i.", "iii", ".i."];

/** What is left of the snowball on the hat. */
const SNOW_HEAP = ["..ssss..", ".swwwws.", "swwwwwws"];

const INVOICE_PAGE = [
  "sssssss",
  "swwwwws",
  "swbbwws",
  "swwwwws",
  "swsssws",
  "swwwwws",
  "swsssws",
  "swwwwws",
  "sssssss",
];

const FALLEN_ARMS: PixelsProps[] = [
  { rows: ["ttt"], left: -6, top: 12 },
  { rows: ["ttt"], left: 16, top: 12 },
];

/** Where the flakes of the cheer start falling. */
const FLURRY = [
  { left: -6, top: -6 },
  { left: -3, top: -9 },
  { left: 2, top: -11 },
  { left: 8, top: -11 },
  { left: 21, top: -8 },
  { left: 23, top: -4 },
];

const OPEN_PRESENT_AT_HAND = {
  rows: OPEN_PRESENT,
  left: PRESENT_LEFT,
  top: PRESENT_TOP + PRESENT_LID.length,
};

const LEGS_TOGETHER = ["..t.t..", "..t.t..", "...t.t."];

const LEGS_APART = [".t...t.", ".t...t.", "t...t.."];

/** Everything the snowman does besides its routine, frame by frame. */
export const SNOWMAN_MOVES = {
  snowflake: getSnowflakeFrames,
  snowball: getSnowballFrames,
  cheer: getCheerFrames,
  melt: getMeltFrames,
  rebuild: getRebuildFrames,
  "melt-and-rebuild": () => {
    return [...getMeltFrames(), ...getRebuildFrames()];
  },
  "peek-out": getPeekOutFrames,
  "wave-goodbye": getWaveGoodbyeFrames,
  snowballs: getSnowballsFrames,
  "fall-apart": getFallApartFrames,
  parachute: getParachuteFrames,
  balloon: getBalloonFrames,
  snowdrift: getSnowdriftFrames,
  "blow-away": getBlowAwayFrames,
  "gift-box": getGiftBoxFrames,
  "back-in-box": getBackInBoxFrames,
  sled: getSledFrames,
  sleigh: getSleighFrames,
  cannon: getCannonFrames,
  "greet-left": () => {
    return getGreetingFrames(-1);
  },
  "greet-right": () => {
    return getGreetingFrames(1);
  },
  peek: getPeekFrames,
  runaway: getRunawayFrames,
  unwrap: getUnwrapFrames,
  friend: getFriendFrames,
  rabbit: getRabbitFrames,
  penguin: getPenguinFrames,
  "snowball-fight": getSnowballFightFrames,
  cocoa: getCocoaFrames,
  lights: getLightsFrames,
  rocket: getRocketFrames,
  skate: getSkateFrames,
} satisfies Record<string, () => SnowmanFrame[]>;

/** The moves whose frames draw the present themselves, rather than have it hang from the hand. */
export const PRESENT_MOVES: readonly SnowmanMoveName[] = [
  "peek",
  "runaway",
  "unwrap",
];
