// @vitest-environment happy-dom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type Control, useForm, useWatch } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ITEM_COLUMN_LABEL_FIELDS } from "@/app/(main)/(app)/utils/item-column-labels";
import { PDF_LABEL_TEXT_FIELDS } from "@/app/(main)/(app)/utils/pdf-labels";
import { getInitialInvoiceData } from "@/app/constants";
import {
  type InvoiceData,
  MAX_PDF_LABEL_LENGTH,
  type SupportedLanguages,
} from "@/app/schema";
import "@testing-library/jest-dom/vitest";

import { trackEvent } from "@/lib/analytics/track-event";

import {
  ContactDetailLabelMenu,
  PdfLabelMenu,
  type PdfLabelTarget,
} from "../pdf-label-menu";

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

vi.mock("@/lib/analytics/track-event", () => {
  return { trackEvent: vi.fn() };
});

describe("PdfLabelMenu", () => {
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

  it("names the desktop menu after what it renames", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));

    expect(
      screen.getByRole("dialog", { name: "Rename the gross amount column" }),
    ).toBeVisible();
  });

  it("keeps the menu open on an IME's Enter, which only picks a candidate word", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));
    const field = screen.getByLabelText("Heading in the PDF");

    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(field, { key: "Enter" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stores a suggestion built from the longest tax label in full, within the schema's limit", async () => {
    const user = userEvent.setup();
    const longTaxLabel = "T".repeat(50);
    renderMenu({ taxLabelText: longTaxLabel });

    await user.click(getPencilButton("Gross amount"));
    await user.click(
      screen.getByRole("button", { name: `Amount incl. ${longTaxLabel}` }),
    );

    const expected = `Amount incl. ${longTaxLabel}`;
    expect(screen.getByTestId("stored-label")).toHaveTextContent(expected);
    expect(expected.length).toBeLessThanOrEqual(MAX_PDF_LABEL_LENGTH);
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

describe("PdfLabelMenu analytics", () => {
  beforeEach(() => {
    vi.mocked(trackEvent).mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("reports the menu opening, and a picked suggestion by name on close", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));

    expect(trackEvent).toHaveBeenCalledExactlyOnceWith({
      event: "pdf_label_menu_opened",
      data: {
        label_target: "gross",
        invoice_language: "en",
        device: "desktop",
        is_renamed: false,
      },
    });

    await user.click(screen.getByRole("button", { name: "Line total" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "pdf_label_renamed",
      data: {
        label_target: "gross",
        invoice_language: "en",
        device: "desktop",
        from_suggestion: true,
        suggestion: "Line total",
        label_length: 10,
        was_renamed_before: false,
      },
    });
  });

  it("never sends typed wording", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));
    await user.type(screen.getByLabelText("Heading in the PDF"), "Acme Ltd");
    await user.keyboard("{Escape}");

    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "pdf_label_renamed",
      data: expect.objectContaining({
        from_suggestion: false,
        suggestion: undefined,
      }) as unknown,
    });
    expect(JSON.stringify(vi.mocked(trackEvent).mock.calls)).not.toContain(
      "Acme",
    );
  });

  it("reports a reset to the default", async () => {
    const user = userEvent.setup();
    renderMenu({ grossAmountColumnLabel: "Line total" });

    await user.click(getPencilButton("Line total"));
    await user.click(screen.getByRole("button", { name: "Reset to default" }));
    await user.keyboard("{Enter}");

    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "pdf_label_reset_to_default",
      data: {
        label_target: "gross",
        invoice_language: "en",
        device: "desktop",
      },
    });
  });

  it("reports nothing but the opening when the label is left as it was", async () => {
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(trackEvent).toHaveBeenCalledTimes(1);
  });
});

describe("PdfLabelMenu for the net and tax amounts", () => {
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

describe("PdfLabelMenu for an item's own fields", () => {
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

describe("PdfLabelMenu for the total and the due date", () => {
  afterEach(() => {
    cleanup();
  });

  it("renames the amount to pay, offering the template's own label first", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "amountDue" });

    await user.click(getPencilButton("Total", "label"));

    expect(screen.getByLabelText("Label in the PDF")).toHaveAttribute(
      "placeholder",
      "To pay",
    );

    const suggestions = screen.getByRole("group", {
      name: "Suggested labels",
    });
    expect(
      within(suggestions)
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual(["To pay", "Amount due", "Total due", "Balance due", "Total"]);

    await user.click(
      within(suggestions).getByRole("button", { name: "Amount due" }),
    );

    expect(screen.getByTestId("stored-label")).toHaveTextContent("Amount due");
  });

  it("offers the Stripe template's 'Amount Due' once, not again as 'Amount due'", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "amountDue", template: "stripe" });

    await user.click(getPencilButton("Total", "label"));

    const suggestions = screen.getByRole("group", {
      name: "Suggested labels",
    });
    expect(
      within(suggestions)
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual(["Amount Due", "Total due", "Balance due", "Total"]);
  });

  it("follows the Stripe template's due date label", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "dueDate", template: "stripe" });

    await user.click(getPencilButton("Payment due", "label"));

    expect(screen.getByLabelText("Label in the PDF")).toHaveAttribute(
      "placeholder",
      "Date due",
    );
  });

  it("titles the phone dialog as a label", async () => {
    viewport.isPhone = true;

    const user = userEvent.setup();
    renderMenu({ column: "dueDate" });

    await user.click(getPencilButton("Payment due", "label"));

    expect(
      screen.getByRole("dialog", { name: "Rename the payment due label" }),
    ).toHaveAccessibleDescription("Its label beside the due date in the PDF.");

    viewport.isPhone = false;
  });
});

describe("PdfLabelMenu for the issue date and signature captions", () => {
  afterEach(() => {
    cleanup();
  });

  it("renames the issue date, offering the template's own label first", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "dateOfIssue" });

    await user.click(getPencilButton("Date of issue", "label"));

    expect(
      within(screen.getByRole("group", { name: "Suggested labels" }))
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual(["Date of issue", "Invoice date", "Issue date", "Date"]);

    await user.click(screen.getByRole("button", { name: "Invoice date" }));

    expect(screen.getByTestId("stored-label")).toHaveTextContent(
      "Invoice date",
    );
  });

  it("names a signature line by the form's title, with the PDF's caption as default", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "personAuthorizedToReceive" });

    await user.click(getPencilButton("Received by", "label"));

    expect(screen.getByLabelText("Label in the PDF")).toHaveAttribute(
      "placeholder",
      "Person authorized to receive",
    );
    expect(
      within(screen.getByRole("group", { name: "Suggested labels" }))
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual([
      "Person authorized to receive",
      "Received by",
      "Customer signature",
      "Accepted by",
    ]);
  });
});

describe("PdfLabelMenu for the seller and buyer headings", () => {
  afterEach(() => {
    cleanup();
  });

  it("offers the Stripe template's buyer heading first, then the suggestions", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "buyer", template: "stripe" });

    await user.click(getPencilButton("Buyer", "heading"));

    expect(screen.getByLabelText("Heading in the PDF")).toHaveAttribute(
      "placeholder",
      "Bill to",
    );

    const suggestions = screen.getByRole("group", {
      name: "Suggested headings",
    });
    expect(
      within(suggestions)
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual(["Bill to", "Client", "Customer", "Billed to"]);
  });

  it("stores a picked seller heading", async () => {
    const user = userEvent.setup();
    renderMenu({ column: "seller" });

    await user.click(getPencilButton("Seller", "heading"));
    await user.click(screen.getByRole("button", { name: "From" }));

    expect(screen.getByTestId("stored-label")).toHaveTextContent("From");
  });
});

describe("PdfLabelMenu on a phone", () => {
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

  it("keeps the field focused through suggestion and reset taps, so the keyboard stays up", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    renderMenu({});

    await user.click(getPencilButton("Gross amount"));
    const field = screen.getByLabelText("Heading in the PDF");

    await user.click(screen.getByRole("button", { name: "Total" }));

    expect(field).toHaveFocus();
    expect(field).toHaveValue("Total");

    await user.click(screen.getByRole("button", { name: "Reset to default" }));

    expect(field).toHaveFocus();
    expect(field).toHaveValue("");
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

describe("ContactDetailLabelMenu", () => {
  afterEach(() => {
    cleanup();
    viewport.isPhone = false;
  });

  it("names the account number until a label is typed, then shows the typed one", async () => {
    const user = userEvent.setup();
    render(<BankLabelHarness detail="accountNumber" />);

    await user.click(getPencilButton("Account Number", "label"));

    const field = screen.getByLabelText("Label in the PDF");
    expect(field).toHaveAttribute("placeholder", "Account Number");
    // no "Account number" beside the default "Account Number"
    expect(
      within(screen.getByRole("group", { name: "Suggested labels" }))
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual(["Account Number", "IBAN", "Bank account"]);
    await user.type(field, "IBAN");
    await user.keyboard("{Enter}");

    expect(screen.getByTestId("stored-bank-label")).toHaveTextContent("IBAN");
    expect(getPencilButton("IBAN", "label")).toHaveAttribute(
      "data-renamed",
      "",
    );
  });

  it("offers the PDF's own SWIFT/BIC label first, stored as empty", async () => {
    const user = userEvent.setup();
    render(<BankLabelHarness detail="swiftBic" initialLabel="BIC" />);

    await user.click(getPencilButton("BIC", "label"));

    const suggestions = screen.getByRole("group", {
      name: "Suggested labels",
    });
    expect(
      within(suggestions)
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual([
      "SWIFT/BIC number",
      "BIC",
      "SWIFT code",
      "Sort code",
      "Routing number",
    ]);

    await user.click(
      within(suggestions).getByRole("button", { name: "SWIFT/BIC number" }),
    );
    expect(screen.getByTestId("stored-bank-label")).toBeEmptyDOMElement();
  });

  it("uses the invoice language's label as the default, without English suggestions", async () => {
    const user = userEvent.setup();
    render(<BankLabelHarness detail="accountNumber" language="pl" />);

    await user.click(getPencilButton("Account Number", "label"));

    expect(screen.getByLabelText("Label in the PDF")).toHaveAttribute(
      "placeholder",
      "Nr konta",
    );
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("titles the phone dialog after the bank detail, in lower case", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    render(<BankLabelHarness detail="accountNumber" />);

    await user.click(getPencilButton("Account Number", "label"));

    expect(
      screen.getByRole("dialog", { name: "Rename the account number label" }),
    ).toBeVisible();
  });

  it("renames the buyer's email label, offering the PDF's own first", async () => {
    viewport.isPhone = true;
    const user = userEvent.setup();
    render(<BankLabelHarness detail="email" party="buyer" />);

    await user.click(getPencilButton("Email", "label"));

    expect(
      screen.getByRole("dialog", { name: "Rename the email label" }),
    ).toBeVisible();
    expect(
      screen.getByText("Its label before the buyer\u2019s email in the PDF."),
    ).toBeVisible();
    expect(
      within(screen.getByRole("group", { name: "Suggested labels" }))
        .getAllByRole("button")
        .map((button) => {
          return button.textContent;
        }),
    ).toEqual(["e-mail", "Email", "Contact", "Billing email"]);

    await user.type(screen.getByLabelText("Label in the PDF"), "Contact");
    await user.keyboard("{Enter}");

    expect(screen.getByTestId("stored-bank-label")).toHaveTextContent(
      "Contact",
    );
  });
});

/** A bare seller form, as the "New seller" dialog holds one, with one bank label chip. */
function BankLabelHarness({
  detail,
  party = "seller",
  initialLabel = "",
  language = "en",
}: BankLabelHarnessProps) {
  const name = LABEL_FIELD_NAMES[detail];
  const { control } = useForm<BankLabelForm>({
    defaultValues: {
      accountNumberLabelText: "",
      swiftBicLabelText: "",
      emailLabelText: "",
      [name]: initialLabel,
    },
  });
  const stored = useWatch({ control, name });

  return (
    <>
      <ContactDetailLabelMenu
        control={control}
        name={name}
        party={party}
        detail={detail}
        language={language}
        testIdPrefix="sellerDialogBank"
      />
      <span data-testid="stored-bank-label">{stored}</span>
    </>
  );
}

const LABEL_FIELD_NAMES = {
  accountNumber: "accountNumberLabelText",
  swiftBic: "swiftBicLabelText",
  email: "emailLabelText",
} as const;

interface BankLabelForm {
  accountNumberLabelText: string;
  swiftBicLabelText: string;
  emailLabelText: string;
}

interface BankLabelHarnessProps {
  detail: keyof typeof LABEL_FIELD_NAMES;
  party?: "seller" | "buyer";
  initialLabel?: string;
  language?: SupportedLanguages;
}

function renderMenu(props: MenuHarnessProps) {
  return render(<MenuHarness {...props} />);
}

function getPencilButton(label: string, noun = "column") {
  return screen.getByRole("button", {
    name: `Rename the '${label}' ${noun} in the PDF`,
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
      <PdfLabelMenu
        control={control as Control<InvoiceData>}
        target={column}
        taxLabelText={taxLabelText}
      />
      <StoredLabel control={control} column={column} />
    </>
  );
}

/** The form's stored heading for the column, so tests read what the PDF would get. */
function StoredLabel({ control, column }: StoredLabelProps) {
  const value = useWatch({ control, name: STORED_FIELDS[column] });

  return <output data-testid="stored-label">{value}</output>;
}

const STORED_FIELDS = { ...ITEM_COLUMN_LABEL_FIELDS, ...PDF_LABEL_TEXT_FIELDS };

interface StoredLabelProps {
  control: Control<InvoiceData>;
  /** Which column's or label's stored text to show. */
  column: PdfLabelTarget;
}

interface MenuHarnessProps {
  /** What the menu renames, `gross` unless a test picks another one. */
  column?: PdfLabelTarget;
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
