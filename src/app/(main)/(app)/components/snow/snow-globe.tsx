import { useId } from "react";

import { Pixels } from "./pixels";

/**
 * The picture on the snow button: a snow globe with the snowman inside, in grey while the snow
 * is off. It fills the button.
 */
export function SnowGlobe({ isOn }: { isOn: boolean }) {
  const id = useId();
  const skyId = `${id}-sky`;
  const glassId = `${id}-glass`;

  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className="size-full">
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            className={
              isOn
                ? "[stop-color:theme(colors.sky.400)]"
                : "[stop-color:theme(colors.slate.300)]"
            }
          />
          <stop
            offset="1"
            className={
              isOn
                ? "[stop-color:theme(colors.sky.200)]"
                : "[stop-color:theme(colors.slate.100)]"
            }
          />
        </linearGradient>
        <clipPath id={glassId}>
          <circle {...GLASS} />
        </clipPath>
      </defs>
      {/* the stand */}
      <path
        d="M5.5 30H30.5L32.5 35Q32.6 36 31.5 36H4.5Q3.4 36 3.5 35Z"
        className={isOn ? "fill-amber-900" : "fill-slate-500"}
      />
      <circle {...GLASS} fill={`url(#${skyId})`} />
      <g clipPath={`url(#${glassId})`}>
        <ellipse
          cx={18}
          cy={34.5}
          rx={20}
          ry={8.5}
          strokeWidth={0.7}
          className={
            isOn ? "fill-white stroke-sky-200" : "fill-white stroke-slate-300"
          }
        />
        <g transform="translate(11 9) scale(2)" shapeRendering="crispEdges">
          <Pixels rows={isOn ? SNOWMAN : GREY_SNOWMAN} />
        </g>
      </g>
      <circle
        {...GLASS}
        className={
          isOn
            ? "fill-none stroke-sky-300 transition-[stroke] duration-200 group-hover:stroke-sky-500"
            : "fill-none stroke-slate-400 transition-[stroke] duration-200 group-hover:stroke-slate-500"
        }
      />
      {/* light on the glass */}
      <path
        d="M5.5 11.5A13.4 13.4 0 0 1 12 4.6"
        strokeWidth={1.6}
        strokeLinecap="round"
        className="fill-none stroke-white/90"
      />
    </svg>
  );
}

const GLASS = { cx: 18, cy: 16.6, r: 16 };

/** The snowman from the PDF preview, small enough for the globe. */
const SNOWMAN = [
  "..rrr..",
  ".rrrrr.",
  ".wwwww.",
  ".wkwkw.",
  ".wwoow.",
  ".ggggg.",
  "wwwwwww",
  "wwwkwww",
  "wwwwwww",
  ".wwwww.",
];

/** The same drawing in greys, for when the snow is off. */
const GREY_SNOWMAN = [
  "..sss..",
  ".sssss.",
  ".wwwww.",
  ".wewew.",
  ".wwnnw.",
  ".sssss.",
  "wwwwwww",
  "wwwewww",
  "wwwwwww",
  ".wwwww.",
];
