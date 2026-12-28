import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import { SNOWMAN_MOVE_STORAGE_KEY } from "@/app/schema";

import type { SnowmanMoveName } from "./snowman-moves";

/** The last move that takes turns, also when that was on an earlier page load. */
export function getLastMove() {
  return getAppStorageItem(SNOWMAN_MOVE_STORAGE_KEY);
}

export function rememberLastMove(move: SnowmanMoveName) {
  setAppStorageItem({ key: SNOWMAN_MOVE_STORAGE_KEY, value: move });
}
