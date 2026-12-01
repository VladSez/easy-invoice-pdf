"use client";

import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { useInView } from "react-intersection-observer";

import { usePrefersReducedMotion } from "@/hooks/use-media-query";

interface UseSceneClockOptions {
  /**
   * How long one run of the scene lasts. A looping scene starts again from 0 after it; a
   * one-off scene stops on it, which is its finished frame.
   */
  durationMs: number;
  /** Start again after `durationMs`, rather than stopping on the last frame. */
  isLooping?: boolean;
  /** Holds the clock where it is, for example while a pointer rests on the scene. */
  isHeld?: boolean;
}

/**
 * The time into a drawn scene's animation, for scenes that act out a step of the app.
 *
 * The clock runs only while at least a fifth of the scene is on screen, the tab is in
 * front and nothing holds it, so a loop nobody can see costs nothing. With Reduced Motion
 * on it never runs and reports `durationMs` (a one-off scene's finished frame), and
 * `isReducedMotion` lets a looping scene pick its own still frame.
 */
export function useSceneClock({
  durationMs,
  isLooping = false,
  isHeld = false,
}: UseSceneClockOptions) {
  const isReducedMotion = usePrefersReducedMotion();

  // a fifth is enough to count as seen; waiting for more makes the start feel late
  const { ref, inView } = useInView({ threshold: 0.2 });

  const isTabVisible = useIsTabVisible();

  // the server, and the first client render that must match it, draw the finished frame:
  // that is the HTML crawlers and readers without JavaScript get, a complete picture
  const [elapsedMs, setElapsedMs] = useState(durationMs);

  // `pending` until the clock has gone back to the start in the browser. A scene's root
  // carries it as `data-scene`, and `globals.css` keeps a pending scene transparent while
  // scripting is on, so nobody with JavaScript sees the finished frame flash first.
  const [phase, setPhase] = useState<"pending" | "live">("pending");

  useLayoutEffect(() => {
    // back to the first frame while the scene is still hidden, then show it next frame,
    // after the jump has painted with its transitions off. This has to follow mount: the
    // server and hydration must both draw the finished frame for the HTML to carry it.
    // eslint-disable-next-line react/set-state-in-effect -- a one-time reset after hydration
    setElapsedMs(0);

    const frame = window.requestAnimationFrame(() => {
      setPhase("live");
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const isFinished = !isLooping && elapsedMs >= durationMs;

  const isRunning =
    inView && isTabVisible && !isHeld && !isReducedMotion && !isFinished;

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    let last = performance.now();

    const interval = window.setInterval(() => {
      const now = performance.now();

      const step = now - last;

      last = now;

      setElapsedMs((previous) => {
        const next = previous + step;

        if (next < durationMs) {
          return next;
        }

        return isLooping ? next % durationMs : durationMs;
      });
    }, TICK_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [isRunning, durationMs, isLooping]);

  return {
    /** Attach to the scene's root, so the clock knows when it is on screen. */
    ref,
    /** Put on the scene's root as `data-scene`; see `[data-scene="pending"]` in `globals.css`. */
    phase,
    elapsedMs: isReducedMotion ? durationMs : elapsedMs,
    isReducedMotion,
    /** Back to the first frame, so a finished one-off scene plays again. */
    restart: () => {
      setElapsedMs(0);
    },
  };
}

/** Whether the page's tab is the one in front. The server, which has no tab, says yes. */
function useIsTabVisible() {
  return useSyncExternalStore(
    subscribeToVisibility,
    () => {
      return document.visibilityState === "visible";
    },
    () => {
      return true;
    },
  );
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);

  return () => {
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * Often enough for typing to look smooth at the scenes' 28 to 60 ms a character, and no
 * more often: every tick re-renders the scene.
 */
const TICK_MS = 40;
