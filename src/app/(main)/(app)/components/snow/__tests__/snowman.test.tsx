// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { trackEvent } from "@/lib/analytics/track-event";

import { Snowman } from "../snowman";
import { setIsSnowOn } from "../use-snow";

vi.mock("@/lib/analytics/track-event", () => {
  return { trackEvent: vi.fn() };
});

describe("Snowman", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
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

  it("comes and goes with the snow", () => {
    render(<Snowman />);
    expect(screen.getByTestId("snowman")).toBeTruthy();

    act(() => {
      setIsSnowOn(false);
    });
    expect(screen.queryByTestId("snowman")).toBeNull();

    act(() => {
      setIsSnowOn(true);
    });
    expect(screen.getByTestId("snowman")).toBeTruthy();
  });

  it("is not there once the season is over", () => {
    vi.setSystemTime(new Date(2027, 1, 1));
    render(<Snowman />);

    expect(screen.queryByTestId("snowman")).toBeNull();
  });

  it.each([
    { date: new Date(2026, 11, 1), hat: "santa-hat" },
    { date: new Date(2027, 0, 10, 23, 59), hat: "santa-hat" },
    { date: new Date(2027, 0, 11), hat: "top-hat" },
  ])("wears a Santa hat until January 10 ($date)", ({ date, hat }) => {
    vi.setSystemTime(date);
    render(<Snowman />);

    expect(screen.getByTestId(hat)).toBeTruthy();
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
