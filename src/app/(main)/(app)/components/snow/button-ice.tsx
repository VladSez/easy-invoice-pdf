import { Icicle } from "./icicle";

/**
 * Glints, cracks and icicles that turn a pill-shaped button into a block of ice. It goes
 * inside the button, behind the label, so the button must be `relative isolate`.
 */
export function ButtonIce() {
  return (
    <svg
      viewBox="0 0 127 26"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-testid="button-ice"
      // over the 1px border too
      className="pointer-events-none absolute -left-px -top-px -z-10 h-[calc(100%+2px)] w-[calc(100%+2px)] overflow-visible fill-none"
    >
      <g strokeLinecap="round" className="stroke-white">
        <path d="M8 4.4Q12 2.5 18 2.4H51M56 2.4H61" strokeWidth={1.3} />
        <path d="M77 23.4H109Q115 23.2 119 20.4" />
      </g>
      <path
        d="M99 0.5L97.2 2.6L98 4.2L96.4 6M97.2 2.6L94.8 3.6M31 25.5L32.6 23.4L32 21.8L33.4 20.2M32.6 23.4L35 22.8"
        strokeWidth={0.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-sky-400"
      />
      {ICICLES.map(({ x, length }) => {
        return <Icicle key={x} x={x} y={25.6} width={3.4} length={length} />;
      })}
    </svg>
  );
}

/** Short enough to end above the form's card, 10px below the button. */
const ICICLES = [
  { x: 19, length: 3.6 },
  { x: 23, length: 2.6 },
  { x: 46, length: 6 },
  { x: 83, length: 4 },
  { x: 87, length: 3 },
  { x: 91, length: 5 },
  { x: 109, length: 4.6 },
];
