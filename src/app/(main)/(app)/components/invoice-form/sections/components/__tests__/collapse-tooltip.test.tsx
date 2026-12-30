// @vitest-environment happy-dom

import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import "@testing-library/jest-dom/vitest";

import { CollapseTooltip } from "../collapse-tooltip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderTooltip(action: "collapse" | "expand") {
  render(
    <TooltipProvider>
      <CollapseTooltip action={action}>
        <button type="button">Toggle</button>
      </CollapseTooltip>
    </TooltipProvider>,
  );

  return screen.getByRole("button", { name: "Toggle" });
}

/** happy-dom doesn't track how focus arrived, so each test says whether it's visible. */
function mockFocusVisible(isVisible: boolean) {
  const matches = Element.prototype.matches;

  vi.spyOn(Element.prototype, "matches").mockImplementation(function (
    this: Element,
    selector: string,
  ) {
    return selector === ":focus-visible"
      ? isVisible
      : matches.call(this, selector);
  });
}

describe("CollapseTooltip", () => {
  it.each([
    {
      action: "collapse",
      text: "Fold these fields into a short summary. Your PDF stays the same.",
    },
    { action: "expand", text: "Show all fields to edit them" },
  ] as const)("says what $action does on hover", async ({ action, text }) => {
    const user = userEvent.setup();

    await user.hover(renderTooltip(action));

    expect(await screen.findByRole("tooltip")).toHaveTextContent(text);
  });

  it("opens on keyboard focus", () => {
    mockFocusVisible(true);
    const button = renderTooltip("expand");

    act(() => {
      button.focus();
    });

    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("stays closed when a click or tap elsewhere moves focus to the button", () => {
    mockFocusVisible(false);
    const button = renderTooltip("expand");

    act(() => {
      button.focus();
    });

    expect(button).toHaveFocus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
