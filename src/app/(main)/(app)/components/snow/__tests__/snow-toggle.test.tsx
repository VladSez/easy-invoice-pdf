// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SNOW_STORAGE_KEY } from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";

function mockReducedMotion(matches: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation((media) => {
    return Object.assign(new EventTarget(), {
      matches,
      media,
    }) as unknown as MediaQueryList;
  });
}

/** A fresh module per test: the choice made on a page lives as long as the page does. */
async function renderToggle() {
  vi.resetModules();
  const { SnowToggle } = await import("../snow-toggle");

  render(
    <TooltipProvider>
      <SnowToggle />
    </TooltipProvider>,
  );
}

function getToggle() {
  return screen.getByRole("button", { name: "Snow" });
}

describe("SnowToggle", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 24));
    localStorage.clear();
    mockReducedMotion(false);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is on by default in December and January", async () => {
    await renderToggle();
    expect(getToggle().getAttribute("aria-pressed")).toBe("true");

    cleanup();
    vi.setSystemTime(new Date(2027, 0, 31));
    await renderToggle();
    expect(getToggle().getAttribute("aria-pressed")).toBe("true");
  });

  it("is not there the rest of the year", async () => {
    for (const month of [1, 6, 10]) {
      vi.setSystemTime(new Date(2027, month, 15));
      await renderToggle();
      expect(screen.queryByRole("button", { name: "Snow" })).toBeNull();
      cleanup();
    }
  });

  it("is not there with Reduced Motion on", async () => {
    mockReducedMotion(true);
    await renderToggle();
    expect(screen.queryByRole("button", { name: "Snow" })).toBeNull();
  });

  it("remembers being turned off, and on again", async () => {
    await renderToggle();

    fireEvent.click(getToggle());
    expect(getToggle().getAttribute("aria-pressed")).toBe("false");
    expect(localStorage.getItem(SNOW_STORAGE_KEY)).toBe("off");

    cleanup();
    await renderToggle();
    expect(getToggle().getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(getToggle());
    expect(getToggle().getAttribute("aria-pressed")).toBe("true");
    expect(localStorage.getItem(SNOW_STORAGE_KEY)).toBe("on");
  });

  it("should snow inside the globe only while the snow is on", async () => {
    await renderToggle();
    expect(screen.getAllByTestId("globe-flake").length).toBeGreaterThan(0);

    fireEvent.click(getToggle());
    expect(screen.queryAllByTestId("globe-flake")).toHaveLength(0);

    fireEvent.click(getToggle());
    expect(screen.getAllByTestId("globe-flake").length).toBeGreaterThan(0);
  });

  // The label is kept from when the tooltip opened, so the closing tooltip doesn't jump when
  // "Hide" becomes the wider "Show"; it must still be fresh the next time it opens
  it("names what a click will do each time its tooltip opens", async () => {
    await renderToggle();

    // tooltips open on focus only when Tab moved it
    fireEvent.keyDown(document.body, { key: "Tab" });
    fireEvent.focus(getToggle());
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Hide snow and snowman",
    );

    fireEvent.click(getToggle());
    fireEvent.blur(getToggle());
    fireEvent.focus(getToggle());
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Show snow and snowman",
    );
  });
});
