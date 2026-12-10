"use client";

import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import {
  COLLAPSED_ITEMS_LOCAL_STORAGE_KEY,
  collapsedItemsSchema,
} from "@/app/schema";

/**
 * The positions of the items folded last time, or none when nothing valid is stored.
 * A broken or tampered value folds nothing rather than failing the form.
 */
export function readCollapsedItemIndexes(): number[] {
  const saved = getAppStorageItem(COLLAPSED_ITEMS_LOCAL_STORAGE_KEY);

  if (!saved) return [];

  try {
    const parsed = collapsedItemsSchema.safeParse(JSON.parse(saved));

    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

/** Remembers which positions are folded, for the next visit. */
export function saveCollapsedItemIndexes(indexes: number[]) {
  setAppStorageItem({
    key: COLLAPSED_ITEMS_LOCAL_STORAGE_KEY,
    value: JSON.stringify(indexes),
  });
}
