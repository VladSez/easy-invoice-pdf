// @vitest-environment happy-dom

import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import "@testing-library/jest-dom/vitest";

import { CollapseTooltip } from "../collapse-tooltip";

afterEach(() => {
  cleanup();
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

  it("opens on keyboard focus", async () => {
    const user = userEvent.setup();
    const button = renderTooltip("expand");

    await user.tab();

    expect(button).toHaveFocus();
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("stays closed when a click or tap elsewhere moves focus to the button", async () => {
    const user = userEvent.setup();
    const button = renderTooltip("expand");

    await user.click(document.body);

    act(() => {
      button.focus();
    });

    expect(button).toHaveFocus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
