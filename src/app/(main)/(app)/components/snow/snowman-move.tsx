import { useEffect, useEffectEvent, useState } from "react";

import { Pixels } from "./pixels";
import type { SnowmanFrame } from "./snowman-frame";
import {
  PRESENT_MOVES,
  SNOWMAN_MOVES,
  type SnowmanMoveName,
} from "./snowman-moves";
import {
  COLUMNS,
  EYES,
  HEAD,
  LEFT_ARM,
  PRESENT,
  PRESENT_LEFT,
  PRESENT_TOP,
  RAISED_FOREARM,
  RAISED_LEFT_ARM,
  RAISED_STRAIGHT_FOREARM,
  RIGHT_FOREARM,
  RIGHT_SHOULDER,
  ROWS,
  SANTA_HAT,
  SCARF_END,
  SHUT_EYES,
  TORSO,
} from "./snowman-pixels";

interface SnowmanMoveProps {
  name: SnowmanMoveName;
  /** Whether it still has its present, which it takes along. */
  hasPresent: boolean;
  /** Called once the last frame has been shown. */
  onEnd: () => void;
}

/** Plays a move of the snowman once, from the start. Give it a `key` to play another one. */
export function SnowmanMove({ name, hasPresent, onEnd }: SnowmanMoveProps) {
  const [frames] = useState(SNOWMAN_MOVES[name]);
  const [index, setIndex] = useState(0);
  const frame = frames[index];
  const handleEnd = useEffectEvent(onEnd);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (index === frames.length - 1) {
        handleEnd();
      } else {
        setIndex(index + 1);
      }
    }, frames[index]?.ms);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [frames, index]);

  return frame ? (
    <SnowmanPose
      frame={frame}
      hasPresentInHand={hasPresent && !PRESENT_MOVES.includes(name)}
    />
  ) : null;
}

interface SnowmanPoseProps {
  frame: SnowmanFrame;
  hasPresentInHand: boolean;
}

/** The nested `<svg>` cuts off what is below the snowman's feet, for when it melts. */
function SnowmanPose({ frame, hasPresentInHand }: SnowmanPoseProps) {
  const {
    x = 0,
    y = 0,
    headX = 0,
    scarfX = 0,
    hatY = 0,
    eyesX = 0,
    eyesY = 0,
    eyes = "open",
    arms = "down",
    isHandStraight = false,
    isNoseGone = false,
    isFromBehind = false,
    isMirrored = false,
    back = [],
    front = [],
  } = frame;
  const isLeftArmUp = arms === "up" || arms === "left-up";
  const isRightArmUp = arms === "up" || arms === "right-up";

  return (
    <svg
      x={LEFT}
      y={TOP}
      width={WIDTH}
      height={ROWS - TOP}
      viewBox={`${LEFT} ${TOP} ${WIDTH} ${ROWS - TOP}`}
      data-testid="snowman-move"
      // it reaches over the links in the header, which stay clickable
      className="pointer-events-none"
    >
      {back.map((pixels, index) => {
        return <Pixels key={index} {...pixels} />;
      })}
      <g
        transform={
          isMirrored
            ? `translate(${x + COLUMNS} 0) scale(-1 1)`
            : `translate(${x} 0)`
        }
      >
        {/* Takes the clicks on the snowman wherever it has got to */}
        <rect
          x={-2}
          y={y}
          width={17}
          height={ROWS}
          fill="transparent"
          className="pointer-events-auto"
        />
        <Pixels rows={isFromBehind ? PLAIN_TORSO : TORSO} top={8 + y} />
        <Pixels rows={SCARF_END} top={9 + y} left={7 + scarfX} />
        <Pixels
          rows={isFromBehind || isNoseGone ? HEAD_WITHOUT_NOSE : HEAD}
          top={3 + y}
          left={headX}
        />
        {eyes === "covered" || isFromBehind ? null : (
          <Pixels
            rows={eyes === "shut" ? SHUT_EYES : EYES}
            top={5 + y + eyesY}
            left={4 + headX + eyesX}
          />
        )}
        <Pixels rows={SANTA_HAT} top={-1 + y + hatY} left={-1 + headX} />
        {arms === "off" ? null : (
          <>
            {isLeftArmUp ? (
              <Pixels rows={RAISED_LEFT_ARM} top={7 + y} left={-2} />
            ) : (
              <Pixels rows={LEFT_ARM} top={9 + y} left={-2} />
            )}
            <Pixels rows={RIGHT_SHOULDER} top={9 + y} left={12} />
            {isRightArmUp ? (
              <Pixels
                rows={isHandStraight ? RAISED_STRAIGHT_FOREARM : RAISED_FOREARM}
                top={7 + y}
                left={13}
              />
            ) : (
              <Pixels rows={RIGHT_FOREARM} top={10 + y} left={13} />
            )}
          </>
        )}
        {hasPresentInHand ? (
          <Pixels
            rows={PRESENT}
            top={PRESENT_TOP + getPresentY({ y, arms })}
            left={PRESENT_LEFT}
          />
        ) : null}
      </g>
      {front.map((pixels, index) => {
        return <Pixels key={index} {...pixels} />;
      })}
    </svg>
  );
}

/** How far the present is moved down from where it hangs: it goes along with the left hand. */
function getPresentY({ y, arms }: Required<Pick<SnowmanFrame, "y" | "arms">>) {
  if (arms === "up") return y - 4;
  // dropped, it stands in the puddle, and goes under with the hat
  if (arms === "off") return 1 + Math.max(0, y - 10);

  return y;
}

/** The area the moves take up, in pixels of the drawing. */
const LEFT = -16;
const TOP = -30;
const WIDTH = 76;

const PLAIN_TORSO = TORSO.map((row) => {
  return row.replace(/k/g, "w");
});

const HEAD_WITHOUT_NOSE = HEAD.map((row) => {
  return row.replace(/o/g, "w");
});
