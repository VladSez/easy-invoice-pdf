// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";

import { setIsSnowOn } from "@/app/(main)/(app)/components/snow/use-snow";
import { GITHUB_URL } from "@/config";
import { formatGithubStarCount } from "@/utils/number-formatter";

import { GitHubStarCTA } from "../github-star-cta";
import { TooltipProvider } from "../ui/tooltip";

vi.mock("@/lib/analytics/track-event", () => {
  return {
    trackEvent: vi.fn(),
  };
});

import { trackEvent } from "@/lib/analytics/track-event";

// The server formats the count (`formatGithubStarCount`) and passes only the label, so
// these cases cover the formatting and the component together.
function renderGitHubStarCTA(githubStarsCount: number) {
  return render(
    <TooltipProvider delayDuration={0}>
      <GitHubStarCTA
        githubStarsLabel={formatGithubStarCount(githubStarsCount)}
      />
    </TooltipProvider>,
  );
}

describe("GitHubStarCTA", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("should render external GitHub link with accessible label", () => {
    renderGitHubStarCTA(100);

    const link = screen.getByTestId("github-star-cta-button");

    expect(link).toHaveAttribute("href", GITHUB_URL);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("aria-label", "Star project on GitHub");
  });

  it("should show lowercase formatted star count when count is greater than 0", () => {
    const githubStarsCount = 1500;

    renderGitHubStarCTA(githubStarsCount);

    const link = screen.getByTestId("github-star-cta-button");

    expect(within(link).getByText("1.5k")).toBeInTheDocument();

    expect(within(link).queryByText("Star on GitHub")).not.toBeInTheDocument();
  });

  it.each([
    { githubStarsCount: 1012, expected: "1k" },
    { githubStarsCount: 1050, expected: "1.1k" },
    { githubStarsCount: 2350, expected: "2.4k" },
  ])(
    "should show $expected for $githubStarsCount stars",
    ({ githubStarsCount, expected }) => {
      renderGitHubStarCTA(githubStarsCount);

      const link = screen.getByTestId("github-star-cta-button");

      expect(within(link).getByText(expected)).toBeInTheDocument();

      expect(
        within(link).queryByText("Star on GitHub"),
      ).not.toBeInTheDocument();
    },
  );

  it("should show unabbreviated star count for three-digit values", () => {
    const githubStarsCount = 969;

    renderGitHubStarCTA(githubStarsCount);

    const link = screen.getByTestId("github-star-cta-button");

    expect(within(link).getByText("969")).toBeInTheDocument();

    expect(within(link).queryByText("Star on GitHub")).not.toBeInTheDocument();
  });

  it("should show lowercase formatted star count when count is over 10k", () => {
    const githubStarsCount = 15_000;

    renderGitHubStarCTA(githubStarsCount);

    const link = screen.getByTestId("github-star-cta-button");

    expect(within(link).getByText("15k")).toBeInTheDocument();

    expect(within(link).queryByText("Star on GitHub")).not.toBeInTheDocument();
  });

  it("should show Star on GitHub label in button when count is 0", () => {
    renderGitHubStarCTA(0);

    const link = screen.getByTestId("github-star-cta-button");

    expect(within(link).getByText("Star on GitHub")).toBeInTheDocument();
  });

  it("should track github_star_cta_clicked on click", async () => {
    const user = userEvent.setup();

    renderGitHubStarCTA(42);

    await user.click(screen.getByTestId("github-star-cta-button"));

    expect(trackEvent).toHaveBeenCalledWith({
      event: "github_star_cta_clicked",
    });
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it("should show Star on GitHub tooltip on hover", async () => {
    const user = userEvent.setup();

    renderGitHubStarCTA(250);

    await user.hover(screen.getByTestId("github-star-cta-button"));

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Star on GitHub",
    );
  });
});

describe("GitHubStarCTA in the snow", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 24));
    mockPrefersReducedMotion(false);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should show settled snow but no falling flakes, whether the snow is on or off", () => {
    renderGitHubStarCTA(1100);
    expect(screen.getByTestId("button-snow")).toBeInTheDocument();
    expect(screen.queryAllByTestId("button-flake")).toHaveLength(0);

    act(() => {
      setIsSnowOn(false);
    });
    expect(screen.getByTestId("button-snow")).toBeInTheDocument();
    expect(screen.queryAllByTestId("button-flake")).toHaveLength(0);
  });

  it("should show a Santa hat in place of the star in winter", () => {
    renderGitHubStarCTA(1100);

    expect(
      within(screen.getByTestId("github-star-cta-button")).getByTestId(
        "santa-hat",
      ),
    ).toBeInTheDocument();
  });

  it("should not be a snow globe outside the snow season", () => {
    vi.setSystemTime(new Date(2027, 1, 1));
    renderGitHubStarCTA(1100);

    expect(screen.queryByTestId("button-snow")).not.toBeInTheDocument();
    expect(screen.queryByTestId("santa-hat")).not.toBeInTheDocument();
  });

  it("should not be a snow globe with Reduced Motion on", () => {
    mockPrefersReducedMotion(true);
    renderGitHubStarCTA(1100);

    expect(screen.queryByTestId("button-snow")).not.toBeInTheDocument();
  });
});

function mockPrefersReducedMotion(matches: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation((media) => {
    return Object.assign(new EventTarget(), {
      matches,
      media,
    }) as unknown as MediaQueryList;
  });
}
