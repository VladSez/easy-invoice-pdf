import { describe, expect, it } from "vitest";

import {
  advanceSnowflakes,
  fitSnowflakes,
  SNOW_CELL_SIZE,
  type Snowflake,
} from "../snowflakes";

const AREA = { width: 700, height: 350 };
const LAST_ROW = AREA.height / SNOW_CELL_SIZE;

describe("fitSnowflakes", () => {
  it("scatters flakes inside the area, more of them in a larger one", () => {
    const flakes = fitSnowflakes({ flakes: [], ...AREA });
    const more = fitSnowflakes({ flakes: [], width: 1400, height: 700 });

    expect(flakes.length).toBeGreaterThan(0);
    expect(more.length).toBeGreaterThan(flakes.length);

    for (const { column, row } of flakes) {
      expect(column * SNOW_CELL_SIZE).toBeLessThanOrEqual(AREA.width);
      expect(row * SNOW_CELL_SIZE).toBeLessThanOrEqual(AREA.height);
    }
  });

  it("keeps the flakes already falling when the area grows", () => {
    const flakes = fitSnowflakes({ flakes: [], ...AREA });
    const grown = fitSnowflakes({ flakes, width: 1400, height: 700 });

    expect(grown.slice(0, flakes.length)).toEqual(flakes);
  });

  it("has no flakes in an area without a size", () => {
    expect(fitSnowflakes({ flakes: [], width: 0, height: 0 })).toEqual([]);
  });
});

describe("advanceSnowflakes", () => {
  const flake: Snowflake = {
    column: 10,
    row: 5,
    isLarge: true,
    ticksPerStep: 2,
    ticks: 0,
  };

  it("drops a flake one cell every `ticksPerStep` ticks", () => {
    const [first] = advanceSnowflakes({ flakes: [flake], ...AREA });
    expect(first).toMatchObject({ row: 5, ticks: 1 });

    const [second] = advanceSnowflakes({
      flakes: [{ ...flake, ticks: 1 }],
      ...AREA,
    });
    expect(second).toMatchObject({ row: 6, ticks: 2 });
  });

  it("starts a flake that reached the bottom again at the top", () => {
    const [restarted] = advanceSnowflakes({
      flakes: [{ ...flake, row: LAST_ROW, ticks: 1 }],
      ...AREA,
    });

    expect(restarted?.row).toBe(0);
  });
});
