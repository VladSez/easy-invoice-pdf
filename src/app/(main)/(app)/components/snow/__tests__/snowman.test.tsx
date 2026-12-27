// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { trackEvent } from "@/lib/analytics/track-event";

import { Snowman } from "../snowman";
import { cheerForInvoice } from "../snowman-cheer";
import { SNOWMAN_MOVES, type SnowmanMoveName } from "../snowman-moves";
import { setIsSnowOn } from "../use-snow";

vi.mock("@/lib/analytics/track-event", () => {
  return { trackEvent: vi.fn() };
});

describe("Snowman", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 11, 24));
    vi.spyOn(window, "matchMedia").mockImplementation((media) => {
      return Object.assign(new EventTarget(), {
        matches: false,
        media,
      }) as unknown as MediaQueryList;
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.mocked(trackEvent).mockClear();
  });

  it("jumps up when the page loads, melts when the snow is turned off, and comes back", () => {
    render(<Snowman />);
    expect(screen.getByTestId("snowman")).toBeTruthy();
    expect(screen.getByTestId("snowman-move")).toBeTruthy();

    playMove("rebuild");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    act(() => {
      setIsSnowOn(false);
    });
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
    expect(screen.getByTestId("snowman").hasAttribute("disabled")).toBe(true);

    playMove("melt");
    expect(screen.queryByTestId("snowman")).toBeNull();

    act(() => {
      setIsSnowOn(true);
    });
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
    expect(screen.getByTestId("snowman").hasAttribute("disabled")).toBe(false);

    playMove("rebuild");
    expect(screen.getByTestId("snowman")).toBeTruthy();
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("stays when the snow is turned back on before it has melted", () => {
    render(<Snowman />);

    act(() => {
      setIsSnowOn(false);
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    act(() => {
      setIsSnowOn(true);
    });
    playMove("melt");

    expect(screen.getByTestId("snowman").hasAttribute("disabled")).toBe(false);
  });

  it("does a move after each round of its routine, but not with the sign up", () => {
    render(<Snowman />);
    playMove("rebuild");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    endRoutine();
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
    playMove("snowflake");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    endRoutine();
    playMove("snowball");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    fireEvent.click(screen.getByTestId("snowman"));
    endRoutine();
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("puts the sign away to cheer for a downloaded invoice", () => {
    render(<Snowman />);
    fireEvent.click(screen.getByTestId("snowman"));
    expect(screen.getByTestId("snowman-sign")).toBeTruthy();

    act(() => {
      cheerForInvoice();
    });
    expect(screen.queryByTestId("snowman-sign")).toBeNull();
    expect(screen.getByTestId("snowman-move")).toBeTruthy();

    playMove("cheer");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("is not there once the season is over", () => {
    vi.setSystemTime(new Date(2027, 1, 1));
    render(<Snowman />);

    expect(screen.queryByTestId("snowman")).toBeNull();
  });

  it("holds up a holiday sign when clicked, and tracks it once", () => {
    render(<Snowman />);
    const snowman = screen.getByRole("button", { name: "Snowman" });
    expect(screen.queryByTestId("snowman-sign")).toBeNull();

    fireEvent.click(snowman);
    expect(screen.getByTestId("snowman-sign")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe(
      "Merry Christmas & Happy New Year!",
    );

    fireEvent.click(snowman);
    expect(screen.queryByTestId("snowman-sign")).toBeNull();

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith({
      event: "snowman_clicked",
      data: { greeting: "Merry Christmas & Happy New Year!" },
    });
  });

  it("wishes only a Happy New Year in January", () => {
    vi.setSystemTime(new Date(2027, 0, 1));
    render(<Snowman />);

    fireEvent.click(screen.getByRole("button", { name: "Snowman" }));

    expect(screen.getByRole("status").textContent).toBe("Happy New Year!");
  });
});

/** Lets the move play to its last frame. Each frame is timed after the one before is shown. */
function playMove(name: SnowmanMoveName) {
  for (const { ms } of SNOWMAN_MOVES[name]) {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  }
}

/** The browser reports the end of each round; there are no CSS animations here. */
function endRoutine() {
  const drawing = screen.getByTestId("snowman").querySelector("svg");

  if (drawing) fireEvent.animationIteration(drawing);
}
