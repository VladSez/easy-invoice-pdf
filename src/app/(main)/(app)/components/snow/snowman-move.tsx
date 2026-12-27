import { useEffect, useEffectEvent, useState } from "react";

import { Pixels } from "./pixels";
import {
  SNOWMAN_MOVES,
  type SnowmanFrame,
  type SnowmanMoveName,
} from "./snowman-moves";
import {
  EYES,
  HEAD,
  LEFT_ARM,
  RAISED_FOREARM,
  RAISED_LEFT_ARM,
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
  /** Called once the last frame has been shown. */
  onEnd: () => void;
}

/** Plays a move of the snowman once, from the start. Give it a `key` to play another one. */
export function SnowmanMove({ name, onEnd }: SnowmanMoveProps) {
  const frames = SNOWMAN_MOVES[name];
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

  return frame ? <SnowmanPose frame={frame} /> : null;
}

/** The nested `<svg>` cuts off what is below the snowman's feet, for when it melts. */
function SnowmanPose({ frame }: { frame: SnowmanFrame }) {
  const {
    y = 0,
    headX = 0,
    hatY = 0,
    eyesX = 0,
    eyesY = 0,
    eyes = "open",
    arms = "down",
    back = [],
    front = [],
  } = frame;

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
      <Pixels rows={TORSO} top={8 + y} />
      <Pixels rows={SCARF_END} top={9 + y} left={7} />
      <Pixels rows={HEAD} top={3 + y} left={headX} />
      {eyes === "covered" ? null : (
        <Pixels
          rows={eyes === "shut" ? SHUT_EYES : EYES}
          top={5 + y + eyesY}
          left={4 + headX + eyesX}
        />
      )}
      <Pixels rows={SANTA_HAT} top={-1 + y + hatY} left={-1 + headX} />
      {arms === "off" ? null : (
        <>
          {arms === "up" ? (
            <Pixels rows={RAISED_LEFT_ARM} top={7 + y} left={-2} />
          ) : (
            <Pixels rows={LEFT_ARM} top={9 + y} left={-2} />
          )}
          <Pixels rows={RIGHT_SHOULDER} top={9 + y} left={12} />
          {arms === "down" ? (
            <Pixels rows={RIGHT_FOREARM} top={10 + y} left={13} />
          ) : (
            <Pixels rows={RAISED_FOREARM} top={7 + y} left={13} />
          )}
        </>
      )}
      {front.map((pixels, index) => {
        return <Pixels key={index} {...pixels} />;
      })}
    </svg>
  );
}

/** The area the moves take up, in pixels of the drawing. */
const LEFT = -16;
const TOP = -14;
const WIDTH = 44;
