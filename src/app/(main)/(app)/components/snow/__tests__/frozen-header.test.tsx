// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StarOnGithubLink } from "../../star-on-github-link";
import { FrozenTitle } from "../frozen-title";
import { setIsSnowOn } from "../use-snow";

describe("frozen header", () => {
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
    // the choice also lives in the module, where clearing the storage doesn't reach it
    setIsSnowOn(true);
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("stays frozen when the snow is turned off", () => {
    render(
      <>
        <FrozenTitle />
        <StarOnGithubLink />
      </>,
    );
    expect(screen.getByTestId("title-frost")).toBeTruthy();
    expect(screen.getByTestId("ice-surface")).toBeTruthy();

    act(() => {
      setIsSnowOn(false);
    });
    expect(screen.getByTestId("title-frost")).toBeTruthy();
    expect(screen.getByTestId("ice-surface")).toBeTruthy();
  });

  it("is not frozen for visitors who prefer reduced motion", () => {
    prefersReducedMotion = true;
    render(
      <>
        <FrozenTitle />
        <StarOnGithubLink />
      </>,
    );

    expect(screen.queryByTestId("title-frost")).toBeNull();
    expect(screen.queryByTestId("ice-surface")).toBeNull();
  });

  it("is not frozen outside the snow season", () => {
    vi.setSystemTime(new Date(2027, 1, 1));
    render(
      <>
        <FrozenTitle />
        <StarOnGithubLink />
      </>,
    );

    expect(screen.queryByTestId("title-frost")).toBeNull();
    expect(screen.queryByTestId("ice-surface")).toBeNull();
  });

  it("puts ice on every letter without repeating the title in the page's text", () => {
    const { container } = render(<FrozenTitle />);

    expect(container.textContent).toBe("EasyInvoicePDF");
    expect(
      Array.from(screen.getByTestId("title-frost").children, (letter) => {
        return letter.querySelector("svg") !== null;
      }),
    ).toEqual(Array.from("EasyInvoicePDF", () => true));
  });

  it("stays a link to the repository", () => {
    render(<StarOnGithubLink />);

    const link = screen.getByRole("link", { name: /Star on GitHub/ });

    expect(link.getAttribute("href")).toBe(
      "https://github.com/VladSez/easy-invoice-pdf",
    );
  });
});
