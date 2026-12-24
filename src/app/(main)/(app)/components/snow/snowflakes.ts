/** The flakes sit on a grid of this many pixels and fall one cell at a time. */
export const SNOW_CELL_SIZE = 7;

/** One flake per this many square pixels. */
const AREA_PER_FLAKE = 3700;

const LARGE_FLAKE_SHARE = 0.36;
const SIDEWAYS_DRIFT_CHANCE = 0.12;

/** A flake, positioned in grid cells. */
export interface Snowflake {
  column: number;
  row: number;
  /** Large flakes are drawn bigger and fall faster, so they read as closer. */
  isLarge: boolean;
  /** The flake falls one cell every this many ticks. */
  ticksPerStep: number;
  /** Ticks since the flake was created. */
  ticks: number;
}

interface SnowGrid {
  columns: number;
  rows: number;
}

interface FitSnowflakesOptions {
  /** The flakes already falling, empty at the start. */
  flakes: Snowflake[];
  /** Width of the snowy area, in CSS pixels. */
  width: number;
  /** Height of the snowy area, in CSS pixels. */
  height: number;
}

/**
 * The flakes for an area of the given size: keeps the ones still inside it and adds or
 * drops the rest, so a resize doesn't reshuffle the whole sky.
 */
export function fitSnowflakes({
  flakes,
  width,
  height,
}: FitSnowflakesOptions): Snowflake[] {
  const { columns, rows } = getSnowGrid({ width, height });
  const count = Math.round((width * height) / AREA_PER_FLAKE);

  const kept = flakes
    .filter((flake) => {
      return flake.column <= columns && flake.row <= rows;
    })
    .slice(0, count);

  const added = Array.from({ length: count - kept.length }, () => {
    return createSnowflake({ columns, rows });
  });

  return [...kept, ...added];
}

interface AdvanceSnowflakesOptions {
  flakes: Snowflake[];
  /** Width of the snowy area, in CSS pixels. */
  width: number;
  /** Height of the snowy area, in CSS pixels. */
  height: number;
}

/** The flakes one tick later. A flake that leaves the bottom starts again at the top. */
export function advanceSnowflakes({
  flakes,
  width,
  height,
}: AdvanceSnowflakesOptions): Snowflake[] {
  const { columns, rows } = getSnowGrid({ width, height });

  return flakes.map((flake) => {
    const ticks = flake.ticks + 1;

    if (ticks % flake.ticksPerStep !== 0) {
      return { ...flake, ticks };
    }

    if (flake.row >= rows) {
      return { ...flake, ticks, row: 0, column: randomInteger(columns) };
    }

    return {
      ...flake,
      ticks,
      row: flake.row + 1,
      column: flake.column + getSidewaysDrift(),
    };
  });
}

function getSnowGrid({
  width,
  height,
}: {
  width: number;
  height: number;
}): SnowGrid {
  return {
    columns: Math.ceil(width / SNOW_CELL_SIZE),
    rows: Math.ceil(height / SNOW_CELL_SIZE),
  };
}

function createSnowflake({ columns, rows }: SnowGrid): Snowflake {
  const isLarge = Math.random() < LARGE_FLAKE_SHARE;

  return {
    column: randomInteger(columns),
    row: randomInteger(rows),
    isLarge,
    ticksPerStep: isLarge ? 2 + randomInteger(2) : 4 + randomInteger(3),
    ticks: randomInteger(6),
  };
}

function getSidewaysDrift() {
  if (Math.random() >= SIDEWAYS_DRIFT_CHANCE) {
    return 0;
  }

  return Math.random() < 0.5 ? -1 : 1;
}

/** A whole number from 0 up to, not including, `max`. */
function randomInteger(max: number) {
  return Math.floor(Math.random() * max);
}
