// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SNOWMAN_MOVE_STORAGE_KEY,
  SNOWMAN_PRESENT_STORAGE_KEY,
  SNOWMAN_VISIT_STORAGE_KEY,
} from "@/app/schema";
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

  it("comes when the page loads, leaves when the snow is turned off, and comes back", () => {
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

    playMove("sled");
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
    // comes back as if it had been gone
    playMove("sled");
    wait(2000);

    expect(screen.getByTestId("snowman").hasAttribute("disabled")).toBe(false);
  });

  it("comes and goes another way each time, and starts over", () => {
    render(<Snowman />);

    for (const { entrance, exit } of [...VISITS, ...VISITS.slice(0, 1)]) {
      playMove(entrance);
      expect(screen.queryByTestId("snowman-move")).toBeNull();
      expect(screen.getByTestId("snowman-present")).toBeTruthy();

      act(() => {
        setIsSnowOn(false);
      });
      playMove(exit);
      expect(screen.queryByTestId("snowman")).toBeNull();

      act(() => {
        setIsSnowOn(true);
      });
    }
  });

  it("goes on with the next way to come after the page is loaded again", () => {
    const { unmount } = render(<Snowman />);
    expect(localStorage.getItem(SNOWMAN_VISIT_STORAGE_KEY)).toBe("rebuild");
    unmount();

    render(<Snowman />);
    expect(localStorage.getItem(SNOWMAN_VISIT_STORAGE_KEY)).toBe("sled");
    playMove("sled");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("starts with the first way to come when the last one is unknown", () => {
    localStorage.setItem(SNOWMAN_VISIT_STORAGE_KEY, "submarine");
    render(<Snowman />);

    expect(localStorage.getItem(SNOWMAN_VISIT_STORAGE_KEY)).toBe("rebuild");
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
    playMove("snowflake");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
    expect(screen.getByTestId("snowman-present")).toBeTruthy();

    unwrapPresent();
    endRoutine();
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("does its first moves with ever longer pauses, and the next one after a round", () => {
    render(<Snowman />);
    playMove("rebuild");

    for (const { pause, move } of [
      { pause: 2500, move: "peek" },
      { pause: 4000, move: "snowflake" },
      { pause: 6000, move: "runaway" },
      { pause: 8000, move: "snowball" },
      { pause: 10_000, move: "peek" },
    ] as const) {
      wait(pause - 1);
      expect(screen.queryByTestId("snowman-move")).toBeNull();
      wait(1);
      expect(screen.getByTestId("snowman-move")).toBeTruthy();
      playMove(move);
      expect(screen.queryByTestId("snowman-move")).toBeNull();
    }

    wait(20_000);
    expect(screen.queryByTestId("snowman-move")).toBeNull();
    endRoutine();
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
    playMove("snowflake");
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it.each([
    { present: "2026", moves: ["friend", "cocoa", "rabbit"] },
    { present: "", moves: ["peek", "snowflake", "runaway"] },
  ] as const)(
    "starts with another move each time the page is loaded: $moves",
    ({ present, moves }) => {
      localStorage.setItem(SNOWMAN_PRESENT_STORAGE_KEY, present);

      for (const move of moves) {
        localStorage.removeItem(SNOWMAN_VISIT_STORAGE_KEY);
        const { unmount } = render(<Snowman />);
        playMove("rebuild");
        wait(2500);
        expect(localStorage.getItem(SNOWMAN_MOVE_STORAGE_KEY)).toBe(move);
        playMove(move);
        expect(screen.queryByTestId("snowman-move")).toBeNull();
        unmount();
      }
    },
  );

  it("sends up its rocket first around New Year, then goes on where it was", () => {
    vi.setSystemTime(new Date(2027, 0, 1));
    localStorage.setItem(SNOWMAN_PRESENT_STORAGE_KEY, "2026");
    localStorage.setItem(SNOWMAN_MOVE_STORAGE_KEY, "skate");
    render(<Snowman />);
    playMove("rebuild");

    const round = ["melt-and-rebuild", ...PLAY_MOVES.slice(0, -1)] as const;

    for (const move of ["rocket", ...round, "rocket"] as const) {
      fireEvent.click(screen.getByTestId("snowman"));
      expect(screen.getByTestId("snowman-move")).toBeTruthy();
      playMove(move);
      expect(screen.queryByTestId("snowman-move")).toBeNull();
    }
  });

  it("does another move for each click when nothing can be stored", () => {
    localStorage.setItem(SNOWMAN_PRESENT_STORAGE_KEY, "2026");
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    render(<Snowman />);
    playMove("rebuild");

    for (const move of ["friend", "cocoa"] as const) {
      fireEvent.click(screen.getByTestId("snowman"));
      playMove(move);
      expect(screen.queryByTestId("snowman-move")).toBeNull();
    }
    expect(localStorage.getItem(SNOWMAN_MOVE_STORAGE_KEY)).toBeNull();
  });

  it("starts with the tiny snowman after the card, whatever it did before", () => {
    localStorage.setItem(SNOWMAN_MOVE_STORAGE_KEY, "runaway");
    render(<Snowman />);
    playMove("rebuild");
    wait(2500);
    playMove("snowball");

    unwrapPresent();
    fireEvent.click(screen.getByTestId("snowman"));
    fireEvent.click(screen.getByTestId("snowman"));
    expect(localStorage.getItem(SNOWMAN_MOVE_STORAGE_KEY)).toBe("friend");
  });

  it("leaves its card up instead of doing its first move", () => {
    render(<Snowman />);
    playMove("rebuild");
    unwrapPresent();
    wait(5000);

    expect(screen.getByTestId("snowman-card")).toBeTruthy();
  });

  it("puts its card away after a while, then goes on with its moves", () => {
    render(<Snowman />);
    playMove("rebuild");
    unwrapPresent();
    wait(9999);
    expect(screen.getByTestId("snowman-card")).toBeTruthy();
    wait(1);
    expect(screen.queryByTestId("snowman-card")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("");

    wait(2500);
    playMove("friend");
  });

  it("does not start a move right after its card was put away", () => {
    render(<Snowman />);
    unwrapPresent();
    wait(2000);
    fireEvent.click(screen.getByTestId("snowman"));
    wait(2499);
    expect(screen.queryByTestId("snowman-move")).toBeNull();
    wait(1);
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
  });

  it("lifts its present with the hand it waves Santa's sleigh off with", () => {
    localStorage.setItem(SNOWMAN_VISIT_STORAGE_KEY, "peek-out");
    render(<Snowman />);
    const frames = SNOWMAN_MOVES.sleigh();
    const waveIndex = frames.findIndex(({ arms }) => {
      return arms === "left-up";
    });

    for (const { ms } of frames.slice(0, waveIndex - 1)) wait(ms);
    const top = getPresentTop();

    wait(frames[waveIndex - 1]?.ms ?? 0);
    expect(getPresentTop()).toBe(top - 4);
  });

  it("follows a cursor nearby until it stops or goes away", () => {
    render(<Snowman />);
    playMove("rebuild");

    moveCursor({ x: 200, y: -50 });
    expect(getEyes()).toEqual({ x: "5", y: "4" });
    moveCursor({ x: -100, y: 20 });
    expect(getEyes()).toEqual({ x: "3", y: "5" });
    moveCursor({ x: 600, y: 20 });
    expect(getEyes()).toBeNull();

    moveCursor({ x: 200, y: 20 });
    expect(getEyes()).not.toBeNull();
    wait(2000);
    expect(getEyes()).toBeNull();
  });

  it("does not look at a finger", () => {
    render(<Snowman />);
    playMove("rebuild");
    moveCursor({ x: 20, y: 20, pointerType: "touch" });

    expect(getEyes()).toBeNull();
    expect(screen.queryByTestId("snowman-move")).toBeNull();
  });

  it("waves once at a cursor that comes close, and again after it has been away", () => {
    render(<Snowman />);
    // it is still coming
    moveCursor({ x: 50, y: 20 });
    playMove("rebuild");
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    moveCursor({ x: 50, y: 20 });
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
    playMove("greet-right");
    moveCursor({ x: 51, y: 20 });
    expect(screen.queryByTestId("snowman-move")).toBeNull();

    moveCursor({ x: 600, y: 20 });
    moveCursor({ x: -20, y: 20 });
    expect(screen.getByTestId("snowman-move")).toBeTruthy();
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
      "Merry Christmas & Happy New Year!",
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
      data: { greeting: "Merry Christmas & Happy New Year!" },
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

  it("wishes a Happy New Year in January when it came in December", () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    render(<Snowman />);
    vi.setSystemTime(new Date(2027, 0, 1));
    unwrapPresent();

    expect(screen.getByRole("status").textContent).toBe("Happy New Year!");
    expect(trackEvent).toHaveBeenCalledWith({
      event: "snowman_clicked",
      data: { greeting: "Happy New Year!" },
    });
  });

  it("wishes only a Happy New Year in January", () => {
    vi.setSystemTime(new Date(2027, 0, 1));
    render(<Snowman />);
    unwrapPresent();

    expect(screen.getByRole("status").textContent).toBe("Happy New Year!");
  });
});

const VISITS = [
  { entrance: "rebuild", exit: "melt" },
  { entrance: "sled", exit: "fall-apart" },
  { entrance: "parachute", exit: "balloon" },
  { entrance: "peek-out", exit: "wave-goodbye" },
  { entrance: "sleigh", exit: "melt" },
  { entrance: "snowdrift", exit: "blow-away" },
  { entrance: "cannon", exit: "balloon" },
  { entrance: "snowballs", exit: "fall-apart" },
  { entrance: "gift-box", exit: "back-in-box" },
] as const;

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

/** Lets the move, which has to be the one playing, play to its last frame. Each frame is timed after the one before is shown. */
function playMove(name: SnowmanMoveName) {
  expect(screen.getByTestId("snowman-move").dataset.move).toBe(name);

  for (const { ms } of SNOWMAN_MOVES[name]()) {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  }
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

interface CursorOptions {
  /** In CSS pixels from the snowman's top left corner, as nothing is laid out here. */
  x: number;
  y: number;
  pointerType?: string;
}

function moveCursor({ x, y, pointerType = "mouse" }: CursorOptions) {
  fireEvent.pointerMove(window, { clientX: x, clientY: y, pointerType });
}

/** Where the eyes that follow the cursor are, `null` when they do not. */
function getEyes() {
  const eye = screen.queryByTestId("snowman-gaze")?.querySelector("rect");

  return eye ? { x: eye.getAttribute("x"), y: eye.getAttribute("y") } : null;
}

/** The top row of the present in its hand: the only thing left of its arm. */
function getPresentTop() {
  const rects = screen.getByTestId("snowman-move").querySelectorAll("rect");
  const tops = Array.from(rects)
    .filter((rect) => {
      return Number(rect.getAttribute("x")) < -2;
    })
    .map((rect) => {
      return Number(rect.getAttribute("y"));
    });

  return Math.min(...tops);
}

/** The browser reports the end of each round; there are no CSS animations here. */
function endRoutine() {
  const drawing = screen.getByTestId("snowman").querySelector("svg");

  if (drawing) fireEvent.animationIteration(drawing);
}
