import { useId } from "react";

import { Pixels } from "./pixels";

/**
 * The picture on the snow button: a snow globe with the snowman inside. While the snow is on it
 * snows in there too; turned off, the same scene is still and grey. It fills the button.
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
        <g
          transform="translate(11.875 11.5) scale(1.75)"
          shapeRendering="crispEdges"
        >
          <Pixels rows={isOn ? SNOWMAN : GREY_SNOWMAN} />
        </g>
        {/* No Reduced Motion fallback, as there is no button then */}
        {isOn
          ? FLAKES.map(({ x, radius, delay }) => {
              return (
                <circle
                  key={x}
                  data-testid="globe-flake"
                  cx={x}
                  cy={-1}
                  r={radius}
                  className="animate-snow-globe-fall fill-white"
                  style={{ animationDelay: `${delay}s` }}
                />
              );
            })
          : null}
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

/** Negative delays, so that it is already snowing when the button appears. */
const FLAKES = [
  { x: 4.5, radius: 0.9, delay: -1.2 },
  { x: 7.5, radius: 0.7, delay: -3.4 },
  { x: 10, radius: 1, delay: -0.3 },
  { x: 14, radius: 0.7, delay: -4.4 },
  { x: 19, radius: 0.9, delay: -2.1 },
  { x: 24, radius: 0.7, delay: -3.8 },
  { x: 26.5, radius: 1, delay: -0.9 },
  { x: 29, radius: 0.7, delay: -2.7 },
  { x: 32, radius: 0.9, delay: -4.8 },
];
