import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import { SNOWMAN_VISIT_STORAGE_KEY } from "@/app/schema";

import type { SnowmanMoveName } from "./snowman-moves";

/** How the snowman comes, and the way of leaving that goes with it. Some of those come twice. */
interface SnowmanVisit {
  entrance: SnowmanMoveName;
  exit: SnowmanMoveName;
}

/** The one after the visit before, also when that was on an earlier page load. */
export function getNextVisit(): SnowmanVisit {
  const previous = getAppStorageItem(SNOWMAN_VISIT_STORAGE_KEY);
  const previousIndex = VISITS.findIndex(({ entrance }) => {
    return entrance === previous;
  });

  return VISITS[previousIndex + 1] ?? FIRST_VISIT;
}

export function rememberVisit({ entrance }: SnowmanVisit) {
  setAppStorageItem({ key: SNOWMAN_VISIT_STORAGE_KEY, value: entrance });
}

const FIRST_VISIT: SnowmanVisit = { entrance: "rebuild", exit: "melt" };

const VISITS: readonly SnowmanVisit[] = [
  FIRST_VISIT,
  { entrance: "sled", exit: "fall-apart" },
  { entrance: "parachute", exit: "balloon" },
  { entrance: "peek-out", exit: "wave-goodbye" },
  { entrance: "sleigh", exit: "melt" },
  { entrance: "snowdrift", exit: "blow-away" },
  { entrance: "cannon", exit: "balloon" },
  { entrance: "snowballs", exit: "fall-apart" },
  { entrance: "gift-box", exit: "back-in-box" },
];
