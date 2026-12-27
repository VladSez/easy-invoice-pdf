export interface PixelsProps {
  /** One letter per pixel, see {@link PIXEL_CLASS_NAMES}; a dot is see-through. */
  rows: readonly string[];
  /** The row and column of the first pixel. */
  top?: number;
  left?: number;
}

/** Pixel art out of SVG `<rect>`s, for the winter drawings. */
export function Pixels({ rows, top = 0, left = 0 }: PixelsProps) {
  return rows.flatMap((row, y) => {
    // a run of same-coloured pixels needs only one `<rect>`
    return Array.from(row.matchAll(/([a-z])\1*/g), ({ 0: run, index }) => {
      return (
        <rect
          key={`${index}-${y}`}
          x={left + index}
          y={top + y}
          width={run.length}
          height={1}
          className={PIXEL_CLASS_NAMES[run.charAt(0)]}
        />
      );
    });
  });
}

const PIXEL_CLASS_NAMES: Record<string, string> = {
  /** The snowman's eyes and buttons */
  k: "fill-slate-900",
  /** Santa hat, bulbs */
  r: "fill-red-600",
  /** The fold in the hat */
  d: "fill-red-800",
  /** Outline, and the hat and scarf of the grey snowman */
  s: "fill-slate-400",
  /** The grey snowman's eyes, button and nose */
  e: "fill-slate-500",
  n: "fill-slate-300",
  /** Snow, and the hat's trim and pompom */
  w: "fill-white",
  /** Carrot nose, tree star */
  o: "fill-amber-500",
  /** Scarf, tree */
  g: "fill-green-700",
  /** The shaded side of the tree */
  f: "fill-green-800",
  /** Twig arms, tree trunk */
  t: "fill-amber-900",
  /** Bulbs */
  y: "fill-amber-300",
  b: "fill-blue-600",
  /** The snowflakes around the snowman, blue to show against the page */
  i: "fill-blue-400",
};
