// @vitest-environment happy-dom

import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useRestorePageScroll } from "../use-restore-page-scroll";

function renderDialogHook() {
  return renderHook(
    ({ isOpen }) => {
      useRestorePageScroll(isOpen);
    },
    { initialProps: { isOpen: false } },
  );
}

describe("useRestorePageScroll", () => {
  const viewport = new EventTarget();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("visualViewport", viewport);
    window.scrollTo(0, 40);
  });

  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("puts the page back when the dialog closes", () => {
    const { rerender } = renderDialogHook();

    rerender({ isOpen: true });
    // what iOS does to show a field above the keyboard
    window.scrollTo(0, 300);
    rerender({ isOpen: false });

    expect(window.scrollY).toBe(40);
  });

  it("puts it back again if the closing keyboard moves it, then lets go", () => {
    const { rerender } = renderDialogHook();
    const input = document.createElement("input");

    document.body.append(input);
    rerender({ isOpen: true });
    input.focus();
    rerender({ isOpen: false });

    window.scrollTo(0, 200);
    viewport.dispatchEvent(new Event("resize"));
    expect(window.scrollY).toBe(40);

    vi.advanceTimersByTime(1000);
    window.scrollTo(0, 200);
    viewport.dispatchEvent(new Event("resize"));
    expect(window.scrollY).toBe(200);
  });

  it("leaves the page alone while no dialog is open", () => {
    const { rerender } = renderDialogHook();

    window.scrollTo(0, 300);
    rerender({ isOpen: false });

    expect(window.scrollY).toBe(300);
  });
});
