// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CurrencyCombobox } from "../currency-combobox";

/** Makes the main pointer a finger (`pointer: coarse`) or a mouse. */
function mockPointer(kind: "touch" | "mouse") {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
    return {
      matches: kind === "touch" && query === "(pointer: coarse)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList;
  });
}

async function openPicker() {
  render(<CurrencyCombobox id="currency" value="EUR" onChange={vi.fn()} />);

  await userEvent.click(screen.getByRole("combobox"));

  return {
    popover: document.querySelector("#currency-listbox"),
    searchBox: await screen.findByPlaceholderText("Search currency..."),
  };
}

describe("CurrencyCombobox", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("leaves the search box unfocused on a touch device, so the keyboard stays down", async () => {
    mockPointer("touch");

    const { searchBox } = await openPicker();

    expect(searchBox).not.toHaveFocus();
    expect(document.querySelector("[cmdk-root]")).toHaveFocus();
  });

  it("still picks a currency with an attached keyboard on a touch device", async () => {
    mockPointer("touch");
    const onChange = vi.fn();
    render(<CurrencyCombobox id="currency" value="EUR" onChange={onChange} />);

    await userEvent.click(screen.getByRole("combobox"));
    await screen.findByPlaceholderText("Search currency...");
    // EUR is highlighted on open, and USD comes right after it
    await userEvent.keyboard("{ArrowDown}{Enter}");

    expect(onChange).toHaveBeenCalledWith("USD");
  });

  it("focuses the search box with a mouse, so typing filters right away", async () => {
    mockPointer("mouse");

    const { searchBox } = await openPicker();

    expect(searchBox).toHaveFocus();
  });

  it("caps the popover to the room available, so the list shrinks and not the search box", async () => {
    mockPointer("touch");

    const { popover } = await openPicker();

    expect(popover).toHaveClass(
      "flex",
      "flex-col",
      "max-h-[var(--radix-popover-content-available-height)]",
    );
    expect(document.querySelector("[cmdk-list]")).toHaveClass("min-h-0");
  });
});
