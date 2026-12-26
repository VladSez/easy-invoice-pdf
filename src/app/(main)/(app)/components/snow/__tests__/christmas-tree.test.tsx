// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChristmasTree } from "../christmas-tree";
import { setIsSnowOn } from "../use-snow";

describe("ChristmasTree", () => {
  let prefersReducedMotion = false;

  beforeEach(() => {
    prefersReducedMotion = false;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 24));
    vi.spyOn(window, "matchMedia").mockImplementation((media) => {
      return Object.assign(new EventTarget(), {
        matches: prefersReducedMotion,
        media,
      }) as unknown as MediaQueryList;
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("comes and goes with the snow", () => {
    render(<ChristmasTree />);
    expect(screen.getByTestId("christmas-tree")).toBeTruthy();

    act(() => {
      setIsSnowOn(false);
    });
    expect(screen.queryByTestId("christmas-tree")).toBeNull();

    act(() => {
      setIsSnowOn(true);
    });
    expect(screen.getByTestId("christmas-tree")).toBeTruthy();
  });

  it.each([
    { date: new Date(2026, 10, 30), isUp: false },
    { date: new Date(2026, 11, 1), isUp: true },
    { date: new Date(2027, 0, 10, 23, 59), isUp: true },
    { date: new Date(2027, 0, 11), isUp: false },
  ])("is up from December to January 10 ($date)", ({ date, isUp }) => {
    vi.setSystemTime(date);
    render(<ChristmasTree />);

    expect(screen.queryByTestId("christmas-tree") !== null).toBe(isUp);
  });

  it("is not there for visitors who prefer reduced motion", () => {
    prefersReducedMotion = true;
    render(<ChristmasTree />);

    expect(screen.queryByTestId("christmas-tree")).toBeNull();
  });
});
