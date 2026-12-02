// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type Control, useForm, useWatch } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ITEM_COLUMN_LABEL_FIELDS,
  type ItemColumn,
} from "@/app/(main)/(app)/utils/item-column-labels";
import { getInitialInvoiceData } from "@/app/constants";
import type { InvoiceData, SupportedLanguages } from "@/app/schema";
import "@testing-library/jest-dom/vitest";

import { ColumnHeadingMenu } from "../column-heading-menu";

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

describe("ColumnHeadingMenu", () => {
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

describe("ColumnHeadingMenu for the net and tax amounts", () => {
  afterEach(() => {
    cleanup();
  });

  it("renames the net amount column, with suggestions of its own", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "net" });

    await user.click(getPencilButton("Net amount"));

    expect(screen.getByLabelText("Heading in the PDF")).toHaveAttribute(
      "placeholder",
      "Net Amount",
    );

    const suggestions = within(
      screen.getByRole("group", { name: "Suggested headings" }),
    ).getAllByRole("button");
    expect(
      suggestions.map((button) => {
        return button.textContent;
      }),
    ).toEqual(["Net Amount", "Amount excl. VAT", "Subtotal", "Net"]);

    await user.click(screen.getByRole("button", { name: "Subtotal" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByTestId("stored-label")).toHaveTextContent("Subtotal");
    expect(getPencilButton("Subtotal")).toHaveFocus();
  });

  it("names the tax amount by the invoice's tax label", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "vat", taxLabelText: "GST" });

    await user.click(getPencilButton("GST amount"));

    expect(screen.getByLabelText("Heading in the PDF")).toHaveAttribute(
      "placeholder",
      "GST Amount",
    );

    const suggestions = within(
      screen.getByRole("group", { name: "Suggested headings" }),
    ).getAllByRole("button");
    expect(
      suggestions.map((button) => {
        return button.textContent;
      }),
    ).toEqual(["GST Amount", "GST", "Tax amount", "Tax"]);
  });

  it("offers a tax label of 'Tax' once", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "vat", taxLabelText: "Tax" });

    await user.click(getPencilButton("Tax amount"));

    expect(screen.getAllByRole("button", { name: "Tax" })).toHaveLength(1);
  });
});

describe("ColumnHeadingMenu for an item's own fields", () => {
  afterEach(() => {
    cleanup();
  });

  it("offers the default template's name heading, with suggestions of its own", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "name" });

    await user.click(getPencilButton("Name"));

    expect(screen.getByLabelText("Heading in the PDF")).toHaveAttribute(
      "placeholder",
      "Name of goods/service",
    );

    const suggestions = screen.getByRole("group", {
      name: "Suggested headings",
    });
    await user.click(
      within(suggestions).getByRole("button", { name: "Description" }),
    );

    expect(screen.getByTestId("stored-label")).toHaveTextContent("Description");
  });

  it("follows the Stripe template's own headings", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "unitPrice", template: "stripe" });

    await user.click(getPencilButton("Unit price"));

    expect(screen.getByLabelText("Heading in the PDF")).toHaveAttribute(
      "placeholder",
      "Unit Price",
    );
  });

  it("names the column by its typed heading", () => {
    renderMenu({ column: "name", nameColumnLabel: "Service" });

    expect(getPencilButton("Service")).toBeVisible();
  });

  it("says the heading is only in the items table, on a phone", async () => {
    viewport.isPhone = true;

    const user = userEvent.setup();
    renderMenu({ column: "quantity" });

    await user.click(getPencilButton("Qty"));

    const dialog = screen.getByRole("dialog", {
      name: "Rename the qty column",
    });
    expect(dialog).toHaveAccessibleDescription(
      "Its heading in the PDF’s items table.",
    );

    viewport.isPhone = false;
  });
});

describe("ColumnHeadingMenu on a phone", () => {
  afterEach(() => {
    cleanup();
    viewport.isPhone = false;
  });

  it("opens a dialog named after the column, with the field focused", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));

    const dialog = screen.getByRole("dialog", {
      name: "Rename the gross amount column",
    });
    expect(dialog).toHaveAccessibleDescription(
      "Its heading in the PDF’s items table and VAT summary.",
    );
    expect(within(dialog).getByLabelText("Heading in the PDF")).toHaveFocus();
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

  it("titles the dialog after the column, keeping a tax label's case", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    renderMenu({ column: "vat" });

    await user.click(getPencilButton("VAT amount"));

    expect(
      screen.getByRole("dialog", { name: "Rename the VAT amount column" }),
    ).toBeVisible();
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
  column = "gross",
  language = "en",
  taxLabelText = "VAT",
  template = "default",
  grossAmountColumnLabel = "",
  nameColumnLabel = "",
}: MenuHarnessProps) {
  const { control } = useForm<InvoiceData>({
    defaultValues: {
      ...getInitialInvoiceData(),
      language,
      taxLabelText,
      template,
      grossAmountColumnLabel,
      nameColumnLabel,
    },
  });

  return (
    <>
      <ColumnHeadingMenu
        control={control as Control<InvoiceData>}
        column={column}
        taxLabelText={taxLabelText}
      />
      <StoredLabel control={control} column={column} />
    </>
  );
}

/** The form's stored heading for the column, so tests read what the PDF would get. */
function StoredLabel({ control, column }: StoredLabelProps) {
  const value = useWatch({ control, name: ITEM_COLUMN_LABEL_FIELDS[column] });

  return <output data-testid="stored-label">{value}</output>;
}

interface StoredLabelProps {
  control: Control<InvoiceData>;
  /** Which amount's stored heading to show. */
  column: ItemColumn;
}

interface MenuHarnessProps {
  /** Which amount the menu renames, `gross` unless a test picks another one. */
  column?: ItemColumn;
  /** The invoice's language, `en` unless a test picks another one. */
  language?: SupportedLanguages;
  /** The invoice's tax label, `VAT` unless a test picks another one. */
  taxLabelText?: string;
  /** The invoice's template, `default` unless a test picks another one. */
  template?: InvoiceData["template"];
  /** The stored gross heading the form starts with. */
  grossAmountColumnLabel?: string;
  /** The stored name heading the form starts with. */
  nameColumnLabel?: string;
}
