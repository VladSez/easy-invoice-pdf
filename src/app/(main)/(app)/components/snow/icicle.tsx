interface IcicleProps {
  /** Where its middle hangs from. */
  x: number;
  y: number;
  width: number;
  length: number;
}

/** A drawn icicle, for use inside an `<svg>`: wide at the top, down to a sharp tip. */
export function Icicle({ x, y, width, length }: IcicleProps) {
  const left = x - width / 2;
  const right = x + width / 2;
  const tip = y + length;

  return (
    <>
      <path
        d={`M${left} ${y}Q${x - width * 0.15} ${y + length * 0.4} ${x} ${tip}Q${x + width * 0.15} ${y + length * 0.4} ${right} ${y}Z`}
        className="fill-sky-400/90"
      />
      <path
        d={`M${x - width * 0.2} ${y + 0.4}L${x - width * 0.08} ${y + length * 0.5}`}
        strokeWidth={0.5}
        strokeLinecap="round"
        className="fill-none stroke-white"
      />
    </>
  );
}
