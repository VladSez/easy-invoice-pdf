"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import {
  advanceSnowflakes,
  fitSnowflakes,
  SNOW_CELL_SIZE,
  type Snowflake,
} from "./snowflakes";
import { useSnow } from "./use-snow";

/**
 * Falling snow that fills its nearest positioned ancestor. Purely decorative: it takes no
 * clicks and is hidden from assistive tech.
 */
export function Snowfall({ className }: { className?: string }) {
  const snow = useSnow();

  return snow === "on" ? <SnowCanvas className={className} /> : null;
}

function SnowCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    let flakes: Snowflake[] = [];
    let isInView = true;

    const resizeObserver = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = canvas;
      const pixelRatio = window.devicePixelRatio || 1;

      // resizing a canvas also clears it, hence the draw right after
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      flakes = fitSnowflakes({ flakes, width, height });
      drawSnowflakes({ canvas, context, flakes });
    });

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isInView = entry?.isIntersecting ?? true;
    });

    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);

    const interval = window.setInterval(() => {
      if (!isInView || document.hidden) return;

      flakes = advanceSnowflakes({
        flakes,
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      });
      drawSnowflakes({ canvas, context, flakes });
    }, TICK_MS);

    return () => {
      window.clearInterval(interval);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="snowfall"
      className={cn("pointer-events-none absolute", className)}
    />
  );
}

interface DrawSnowflakesOptions {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  flakes: Snowflake[];
}

function drawSnowflakes({ canvas, context, flakes }: DrawSnowflakesOptions) {
  context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  for (const { column, row, isLarge } of flakes) {
    const x = column * SNOW_CELL_SIZE;
    const y = row * SNOW_CELL_SIZE;

    context.fillStyle = isLarge ? LARGE_FLAKE_COLOR : SMALL_FLAKE_COLOR;
    context.beginPath();
    context.arc(x, y, isLarge ? 1.4 : 0.7, 0, Math.PI * 2);
    context.fill();
  }
}

const TICK_MS = 90;

/** Tailwind's `slate-500` at 75%. */
const LARGE_FLAKE_COLOR = "rgb(100 116 139 / 75%)";
/** Tailwind's `slate-400` at 75%. */
const SMALL_FLAKE_COLOR = "rgb(148 163 184 / 75%)";
