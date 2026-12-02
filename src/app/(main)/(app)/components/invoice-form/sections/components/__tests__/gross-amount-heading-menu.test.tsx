// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type Control, useForm, useWatch } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import type { InvoiceData, SupportedLanguages } from "@/app/schema";
import "@testing-library/jest-dom/vitest";

import { GrossAmountHeadingMenu } from "../gross-amount-heading-menu";

const viewport = vi.hoisted(() => {
  return { isPhone: false };
});

vi.mock("@/hooks/use-media-query", () => {
  return {
    useIsPhoneWidth: () => {
      return viewport.isPhone;
    },
  };
});

describe("GrossAmountHeadingMenu", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the column's name with a pencil before anything is renamed", () => {
    renderMenu({});

    expect(getPencilButton("Gross amount")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens a menu with the language's default as placeholder and help text", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));

    const field = screen.getByLabelText("Heading in the PDF");
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("placeholder", "Gross amount");
    expect(field).toHaveAccessibleDescription(
      "Leave empty to use “Gross amount” in the invoice's language.",
    );
    expect(
      screen.queryByRole("button", { name: "Reset to default" }),
    ).not.toBeInTheDocument();
  });

  it("stores the typed heading and names the column by it", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));
    await user.type(screen.getByLabelText("Heading in the PDF"), "Line total");
    await user.keyboard("{Enter}");

    expect(screen.getByTestId("stored-label")).toHaveTextContent("Line total");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getPencilButton("Line total")).toHaveFocus();
  });

  it("fills the heading from a suggestion, with the invoice's tax label", async () => {
    const user = userEvent.setup();
    renderMenu({ taxLabelText: "GST" });

    await user.click(getPencilButton("Gross amount"));

    const suggestions = screen.getByRole("group", {
      name: "Suggested headings",
    });
    await user.click(
      within(suggestions).getByRole("button", { name: "Amount incl. GST" }),
    );

    expect(screen.getByTestId("stored-label")).toHaveTextContent(
      "Amount incl. GST",
    );
    expect(
      within(suggestions).getByRole("button", { name: "Amount incl. GST" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("stores the default suggestion as empty, so it stays translated", async () => {
    const user = userEvent.setup();
    renderMenu({ grossAmountColumnLabel: "Total" });

    await user.click(getPencilButton("Total"));
    await user.click(screen.getByRole("button", { name: "Gross amount" }));

    expect(screen.getByTestId("stored-label")).toHaveTextContent(/^$/);
  });

  it("resets to the default and keeps focus in the menu", async () => {
    const user = userEvent.setup();
    renderMenu({ grossAmountColumnLabel: "Line total" });

    await user.click(getPencilButton("Line total"));
    await user.click(screen.getByRole("button", { name: "Reset to default" }));

    expect(screen.getByTestId("stored-label")).toHaveTextContent(/^$/);
    expect(screen.getByLabelText("Heading in the PDF")).toHaveFocus();
  });

  it("offers no English suggestions on an invoice in another language", async () => {
    const user = userEvent.setup();
    renderMenu({ language: "pl" });

    await user.click(getPencilButton("Gross amount"));

    expect(screen.getByLabelText("Heading in the PDF")).toHaveAttribute(
      "placeholder",
      "Kwota brutto",
    );
    expect(
      screen.queryByRole("group", { name: "Suggested headings" }),
    ).not.toBeInTheDocument();
  });
});

describe("GrossAmountHeadingMenu on a phone", () => {
  afterEach(() => {
    cleanup();
    viewport.isPhone = false;
    vi.unstubAllGlobals();
  });

  it("opens a bottom sheet named after the column, with the field focused", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));

    const sheet = screen.getByRole("dialog", {
      name: "Rename the gross amount column",
    });
    expect(sheet).toHaveAccessibleDescription(
      "Its heading in the PDF's items table and VAT summary.",
    );
    expect(within(sheet).getByLabelText("Heading in the PDF")).toHaveFocus();
  });

  it("stores the picked suggestion and closes on Done, focus back on the label", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));
    await user.click(screen.getByRole("button", { name: "Total" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByTestId("stored-label")).toHaveTextContent("Total");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getPencilButton("Total")).toHaveFocus();
  });

  it("sits right above the on-screen keyboard", async () => {
    viewport.isPhone = true;
    // a 300px keyboard over an 800px-tall layout viewport
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal(
      "visualViewport",
      Object.assign(new EventTarget(), { height: 500, offsetTop: 0 }),
    );
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));

    expect(screen.getByTestId("grossAmountHeadingMenu")).toHaveStyle({
      bottom: "300px",
    });
  });
});

function renderMenu(props: MenuHarnessProps) {
  return render(<MenuHarness {...props} />);
}

function getPencilButton(label: string) {
  return screen.getByRole("button", {
    name: `Rename the '${label}' column in the PDF`,
  });
}

function MenuHarness({
  language = "en",
  taxLabelText = "VAT",
  grossAmountColumnLabel = "",
}: MenuHarnessProps) {
  const { control } = useForm<InvoiceData>({
    defaultValues: {
      ...getInitialInvoiceData(),
      language,
      taxLabelText,
      grossAmountColumnLabel,
    },
  });

  return (
    <>
      <GrossAmountHeadingMenu
        control={control as Control<InvoiceData>}
        taxLabelText={taxLabelText}
      />
      <StoredLabel control={control} />
    </>
  );
}

/** The form's stored heading, so tests read what the PDF would get. */
function StoredLabel({ control }: { control: Control<InvoiceData> }) {
  const value = useWatch({ control, name: "grossAmountColumnLabel" });

  return <output data-testid="stored-label">{value}</output>;
}

interface MenuHarnessProps {
  /** The invoice's language, `en` unless a test picks another one. */
  language?: SupportedLanguages;
  /** The invoice's tax label, `VAT` unless a test picks another one. */
  taxLabelText?: string;
  /** The stored heading the form starts with. */
  grossAmountColumnLabel?: string;
}
