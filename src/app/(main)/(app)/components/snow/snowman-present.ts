import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import { SNOWMAN_PRESENT_STORAGE_KEY } from "@/app/schema";

/** Whether the visitor has opened this winter's present. There is a new one every December. */
export function getIsPresentOpened() {
  return (
    getAppStorageItem(SNOWMAN_PRESENT_STORAGE_KEY) === getWinter(new Date())
  );
}

export function rememberPresentOpened() {
  setAppStorageItem({
    key: SNOWMAN_PRESENT_STORAGE_KEY,
    value: getWinter(new Date()),
  });
}

/** The year the winter began in: January still belongs to the December before it. */
function getWinter(date: Date) {
  const year = date.getFullYear();

  return String(date.getMonth() === 0 ? year - 1 : year);
}
