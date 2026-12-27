// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SNOWMAN_PRESENT_STORAGE_KEY } from "@/app/schema";
import { trackEvent } from "@/lib/analytics/track-event";

import { Snowman } from "../snowman";
import { cheerForInvoice } from "../snowman-cheer";
import type { SnowmanFrame } from "../snowman-frame";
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

  it("plays with its present after each round of its routine, but not with the card up", () => {
    render(<Snowman />);
    playMove("rebuild");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    endRoutine();
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
    playMove("peek");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    endRoutine();
    playMove("runaway");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
    expect(screen.getByTestId("snowman-present")).toBeTruthy();

    unwrapPresent();
    endRoutine();
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("does another move after each round once the present is gone", () => {
    localStorage.setItem(SNOWMAN_PRESENT_STORAGE_KEY, "2026");
    render(<Snowman />);
    playMove("rebuild");

    endRoutine();
    playMove("friend");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    endRoutine();
    playMove("cocoa");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("plays all of its moves in turn, and starts over", () => {
    localStorage.setItem(SNOWMAN_PRESENT_STORAGE_KEY, "2026");
    render(<Snowman />);
    playMove("rebuild");

    for (const name of [...PLAY_MOVES, ...PLAY_MOVES.slice(0, 1)]) {
      fireEvent.click(screen.getByTestId("snowman"));
      expect(screen.getByTestId("snowman-move")).toBeTruthy();
      playMove(name);
      expect(screen.queryByTestId("snowman-move")).toBeNull();
    }
  });

  it.each([
    {
      day: "December 30",
      date: new Date(2026, 11, 30, 23, 59),
      move: "friend",
    },
    { day: "December 31", date: new Date(2026, 11, 31), move: "rocket" },
    { day: "January 6", date: new Date(2027, 0, 6, 23, 59), move: "rocket" },
    { day: "January 7", date: new Date(2027, 0, 7), move: "friend" },
  ] as const)("starts with the $move on $day", ({ date, move }) => {
    vi.setSystemTime(date);
    localStorage.setItem(SNOWMAN_PRESENT_STORAGE_KEY, "2026");
    render(<Snowman />);
    playMove("rebuild");

    fireEvent.click(screen.getByTestId("snowman"));
    playMove(move);
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it.each([
    { date: new Date(2026, 11, 31), year: "2027" },
    { date: new Date(2027, 0, 1), year: "2027" },
    { date: new Date(2028, 0, 6), year: "2028" },
  ])("writes $year in the sky for $date", ({ date, year }) => {
    vi.setSystemTime(date);
    const lastYear = SNOWMAN_MOVES.rocket().findLast(({ ms }) => {
      return ms === 1300;
    });

    expect(getYear(lastYear?.front)).toBe(year);
  });

  it("brings one present a winter", () => {
    const { unmount } = render(<Snowman />);
    unwrapPresent();
    unmount();

    // the same winter
    vi.setSystemTime(new Date(2027, 0, 2));
    const { unmount: unmountInJanuary } = render(<Snowman />);
    expect(screen.queryByTestId("snowman-present")).toBeNull();
    expect(screen.getByRole("button", { name: "Snowman" })).toBeTruthy();
    fireEvent.click(screen.getByTestId("snowman"));
    playMove("rocket");
    expect(screen.queryByTestId("snowman-card")).toBeNull();
    unmountInJanuary();

    vi.setSystemTime(new Date(2027, 11, 1));
    render(<Snowman />);
    expect(screen.getByTestId("snowman-present")).toBeTruthy();
  });

  it("brings the present again when its card was never up", () => {
    const { unmount } = render(<Snowman />);
    fireEvent.click(screen.getByTestId("snowman"));
    act(() => {
      cheerForInvoice();
    });
    playMove("cheer");
    expect(screen.queryByTestId("snowman-card")).toBeNull();
    unmount();
    render(<Snowman />);

    expect(screen.getByTestId("snowman-present")).toBeTruthy();
  });

  it("puts the card away to cheer for a downloaded invoice", () => {
    render(<Snowman />);
    unwrapPresent();
    expect(screen.getByTestId("snowman-card")).toBeTruthy();

    act(() => {
      cheerForInvoice();
    });
    playMove("cheer");

    expect(screen.queryByTestId("snowman-card")).toBeNull();
    expect(screen.queryByTestId("snowman-move")).toBeNull();
    expect(screen.queryByTestId("snowman-present")).toBeNull();
  });

  it("keeps its present while it cheers", () => {
    render(<Snowman />);
    act(() => {
      cheerForInvoice();
    });
    playMove("cheer");

    expect(screen.getByTestId("snowman-present")).toBeTruthy();
  });

  it("is not there once the season is over", () => {
    vi.setSystemTime(new Date(2027, 1, 1));
    render(<Snowman />);

    expect(screen.queryByTestId("snowman")).toBeNull();
  });

  it("unwraps a holiday card, puts it away, and tracks it once", () => {
    render(<Snowman />);
    playMove("rebuild");
    expect(screen.getByTestId("snowman-present")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Snowman with a present" }),
    );
    expect(screen.queryByTestId("snowman-present")).toBeNull();
    expect(screen.queryByTestId("snowman-card")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(
      "Merry Christmas and Happy New Year!",
    );

    playMove("unwrap");
    expect(screen.getByTestId("snowman-card")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Snowman with a holiday card" }),
    );
    expect(screen.queryByTestId("snowman-card")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.getByRole("button", { name: "Snowman" })).toBeTruthy();

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith({
      event: "snowman_clicked",
      data: { greeting: "Merry Christmas and Happy New Year!" },
    });
  });

  it("shows the card at once when clicked again during the unwrapping", () => {
    render(<Snowman />);
    fireEvent.click(screen.getByTestId("snowman"));
    fireEvent.click(screen.getByTestId("snowman"));

    expect(screen.getByTestId("snowman-card")).toBeTruthy();
  });

  it("does another move for each click once the card is put away", () => {
    render(<Snowman />);
    unwrapPresent();
    fireEvent.click(screen.getByTestId("snowman"));
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    fireEvent.click(screen.getByTestId("snowman"));
    const firstMove = screen.getByTestId("snowman-move");

    // a click during a move goes on to the next one
    fireEvent.click(screen.getByTestId("snowman"));
    expect(screen.getByTestId("snowman-move")).not.toBe(firstMove);
    playMove("cocoa");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("wishes only a Happy New Year in January", () => {
    vi.setSystemTime(new Date(2027, 0, 1));
    render(<Snowman />);
    unwrapPresent();

    expect(screen.getByRole("status").textContent).toBe("Happy New Year!");
  });
});

const PLAY_MOVES = [
  "friend",
  "cocoa",
  "rabbit",
  "snowball",
  "penguin",
  "lights",
  "snowball-fight",
  "snowflake",
  "skate",
  "melt-and-rebuild",
] as const;

/** Reads the digits off the sky. */
function getYear(digits: SnowmanFrame["front"] = []) {
  return digits
    .map(({ rows }) => {
      return DIGITS[rows.join("/")];
    })
    .join("");
}

const DIGITS: Record<string, string> = {
  "rrr/r.r/r.r/r.r/rrr": "0",
  "rrr/..r/rrr/r../rrr": "2",
  "rrr/..r/..r/.r./.r.": "7",
  "rrr/r.r/rrr/r.r/rrr": "8",
};

function unwrapPresent() {
  fireEvent.click(screen.getByTestId("snowman"));
  playMove("unwrap");
}

/** Lets the move play to its last frame. Each frame is timed after the one before is shown. */
function playMove(name: SnowmanMoveName) {
  for (const { ms } of SNOWMAN_MOVES[name]()) {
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
