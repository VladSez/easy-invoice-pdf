"use client";

import { useSyncExternalStore } from "react";

import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import { SNOW_STORAGE_KEY } from "@/app/schema";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

/**
 * `off` hides the snowflakes and the snowman; `unavailable` hides every winter decoration
 * and the toggle.
 */
type SnowState = "on" | "off" | "unavailable";

/** It snows in December and January, on the visitor's own clock. */
const SNOW_MONTHS = [11, 0];

const snowListeners = new Set<() => void>();

/** The choice made on this page, so the toggle also works where storage is blocked. */
let currentChoice: "on" | "off" | null = null;

/**
 * Whether it is snowing. On by default in season; the visitor's choice is remembered.
 *
 * Unavailable with Reduced Motion on: flakes that don't fall look like specks of dirt.
 */
export function useSnow(): SnowState {
  // `undefined` until it has been read in an effect
  const prefersReducedMotion = usePrefersReducedMotion();
  const snow = useSyncExternalStore(
    subscribeToSnow,
    getSnowSnapshot,
    getServerSnowSnapshot,
  );

  return prefersReducedMotion === false ? snow : "unavailable";
}

/**
 * Whether the decorations that stay when the snow is turned off are up: the ice in the header
 * and the Christmas tree. True in the snow season, unless Reduced Motion is on.
 */
export function useIsWinter() {
  return useSnow() !== "unavailable";
}

/** Turns the snow on or off, and remembers it for the next visit. */
export function setIsSnowOn(isOn: boolean) {
  currentChoice = isOn ? "on" : "off";

  setAppStorageItem({ key: SNOW_STORAGE_KEY, value: currentChoice });

  for (const listener of snowListeners) {
    listener();
  }
}

function subscribeToSnow(onStoreChange: () => void) {
  snowListeners.add(onStoreChange);

  return () => {
    snowListeners.delete(onStoreChange);
  };
}

function getSnowSnapshot(): SnowState {
  if (!SNOW_MONTHS.includes(new Date().getMonth())) {
    return "unavailable";
  }

  const choice = currentChoice ?? getAppStorageItem(SNOW_STORAGE_KEY);

  return choice === "off" ? "off" : "on";
}

/** The page is prerendered once for every month of the year, so without snow. */
function getServerSnowSnapshot(): SnowState {
  return "unavailable";
}
