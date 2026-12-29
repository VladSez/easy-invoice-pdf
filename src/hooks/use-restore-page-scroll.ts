import { useEffect } from "react";

/**
 * Puts the page back where it was when a dialog closes. On an iPhone, focusing a field low
 * in the dialog scrolls the page behind it to make room for the keyboard, and iOS leaves
 * it there once the keyboard is gone. The page is locked while the dialog is open, so
 * nothing the user scrolled themselves is undone.
 */
export function useRestorePageScroll(isDialogOpen: boolean) {
  useEffect(() => {
    if (!isDialogOpen) return;

    const { scrollX, scrollY } = window;

    const restore = () => {
      if (window.scrollX !== scrollX || window.scrollY !== scrollY) {
        window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
      }
    };

    return () => {
      restore();

      // closed with the keyboard still up: iOS can move the page again as it slides away
      if (isTextFieldFocused()) {
        window.visualViewport?.addEventListener("resize", restore);
        window.setTimeout(() => {
          window.visualViewport?.removeEventListener("resize", restore);
        }, KEYBOARD_CLOSE_TIME);
      }
    };
  }, [isDialogOpen]);
}

function isTextFieldFocused() {
  return Boolean(document.activeElement?.matches("input, textarea"));
}

/** Long enough for the phone's keyboard to slide away, in milliseconds. */
const KEYBOARD_CLOSE_TIME = 600;
