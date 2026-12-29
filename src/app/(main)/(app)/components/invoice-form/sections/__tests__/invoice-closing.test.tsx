// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import type { InvoiceData, SupportedNumberFormatLocale } from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MOCK_INVOICE_ITEM_DATA } from "@/utils/__tests__/data";
import "@testing-library/jest-dom/vitest";

vi.mock("@/lib/analytics/track-event", () => {
  return {
    trackEvent: vi.fn(),
  };
});

import { trackEvent } from "@/lib/analytics/track-event";

import { InvoiceClosing } from "../invoice-closing";

interface HarnessProps {
  /** Overrides applied to the initial invoice. */
  overrides?: Partial<InvoiceData>;
  template?: InvoiceData["template"];
  /** The invoice's number format, as the form resolves it. */
  numberFormatLocale?: SupportedNumberFormatLocale;
}

function Harness({
  overrides,
  template = "default",
  numberFormatLocale = "en",
}: HarnessProps) {
  const defaultValues = useMemo(() => {
    return {
      ...getInitialInvoiceData(),
      items: [MOCK_INVOICE_ITEM_DATA, MOCK_INVOICE_ITEM_DATA],
      total: 494.46,
      template,
      ...overrides,
    };
  }, [overrides, template]);

  const { control, getValues, setValue } = useForm<InvoiceData>({
    defaultValues,
  });

  useEffect(() => {
    formHandle.getValues = getValues;
  }, [getValues]);

  return (
    <TooltipProvider delayDuration={0}>
      <InvoiceClosing
        control={control}
        errors={{}}
        getValues={getValues}
        setValue={setValue}
        currency="EUR"
        template={template}
        numberFormatLocale={numberFormatLocale}
        taxLabelText="VAT"
      />
    </TooltipProvider>
  );
}

const SIGNATURE = "data:image/png;base64,iVBORw0KGgo=";

/** The rendered form's `getValues`, so a test can check what an action stored. */
const formHandle: { getValues?: () => InvoiceData } = {};

function readForm(): InvoiceData {
  if (!formHandle.getValues) throw new Error("the form has not rendered yet");

  return formHandle.getValues();
}

/** Opens the totals' "Edit rows" dialog, on either template, and returns it. */
async function openRowsDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Edit rows" }));

  return await screen.findByRole("dialog", { name: "Totals rows" });
}

interface RenameFromChipArgs {
  user: ReturnType<typeof userEvent.setup>;
  /** Where the chip is. */
  container: HTMLElement;
  /** The chip's accessible name. */
  chipName: string;
  /** The label to type. */
  label: string;
}

/** Opens a label's rename chip, types a label and confirms it with Enter. */
async function renameFromChip({
  user,
  container,
  chipName,
  label,
}: RenameFromChipArgs) {
  await user.click(within(container).getByRole("button", { name: chipName }));
  await user.type(
    await screen.findByRole("textbox", { name: "Label in the PDF" }),
    `${label}{Enter}`,
  );
}

function getPill(name: string) {
  return screen.getByRole("button", { name });
}

function getPart(name: string) {
  return screen.getByRole("region", { name });
}

describe("InvoiceClosing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    formHandle.getValues = undefined;
  });

  it("offers 'Show in PDF' under the totals, but not on the Stripe template", () => {
    const { rerender } = render(<Harness />);

    expect(
      screen
        .getByTestId("total")
        .compareDocumentPosition(getPart("Show in PDF")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // it prints neither a number column nor a summary table
    rerender(<Harness template="stripe" />);
    expect(
      screen.queryByRole("region", { name: "Show in PDF" }),
    ).not.toBeInTheDocument();
  });

  it("totals the items' net and tax amounts beside the invoice total", () => {
    render(<Harness />);

    // two mock items of 201.00 net and 46.23 VAT each
    expect(screen.getByTestId("totalNetAmount")).toHaveTextContent(
      "402.00 EUR",
    );
    expect(screen.getByTestId("totalVatAmount")).toHaveTextContent("92.46 EUR");
    expect(screen.getByTestId("total")).toHaveTextContent("494.46 EUR");
  });

  it.each(["default", "stripe"] as const)(
    "shows the same Subtotal, tax and Total rows on the %s card, tax rate or not",
    (template) => {
      render(
        <Harness
          template={template}
          overrides={{
            items: [{ ...MOCK_INVOICE_ITEM_DATA, vat: "NP", vatAmount: 0 }],
          }}
        />,
      );

      const totals = screen.getByTestId("total").closest("dl")!;
      const names = within(totals)
        .getAllByRole("term")
        .map((term) => {
          return term.textContent;
        });

      expect(names).toEqual(["Subtotal", "VAT", "Total"]);
    },
  );

  it("shows the Stripe subtotal, tax and amount due, as short as the default template's", () => {
    render(<Harness template="stripe" />);

    const totals = screen.getByTestId("total").closest("dl")!;

    expect(within(totals).getByText("Subtotal")).toBeInTheDocument();
    expect(within(totals).getByText("VAT")).toBeInTheDocument();
    // the card says "Total" in both templates; Edit rows gives the PDF's "Amount Due"
    expect(within(totals).getByText("Total")).toBeInTheDocument();
    // the rows that repeat another amount live in the Edit rows dialog
    expect(
      within(totals).queryByText("Total excluding tax"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("totalNetAmount")).toHaveTextContent("402.00");
    expect(screen.getByTestId("totalVatAmount")).toHaveTextContent("92.46");
    expect(screen.getByTestId("total")).toHaveTextContent("494.46");
  });

  it("leaves out Total excluding tax and the tax row when no item has a tax rate, as the PDF does", async () => {
    const user = userEvent.setup();

    render(
      <Harness
        template="stripe"
        overrides={{
          items: [{ ...MOCK_INVOICE_ITEM_DATA, vat: "NP", vatAmount: 0 }],
        }}
      />,
    );

    const dialog = await openRowsDialog(user);

    expect(
      within(dialog).queryByRole("switch", {
        name: "Show Total excluding tax in PDF",
      }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("switch", { name: "Show VAT in PDF" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("switch", { name: "Show Total in PDF" }),
    ).toBeInTheDocument();
  });

  it("switches off the Stripe totals rows that repeat another row, both on by default", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    expect(screen.queryByText(/left out of the PDF/)).not.toBeInTheDocument();

    const dialog = await openRowsDialog(user);
    const totalExcludingTax = within(dialog).getByRole("switch", {
      name: "Show Total excluding tax in PDF",
    });
    const total = within(dialog).getByRole("switch", {
      name: "Show Total in PDF",
    });

    // an invoice saved before the switches existed has neither field
    expect(totalExcludingTax).toBeChecked();
    expect(total).toBeChecked();
    // the switch's colors hang on data-state
    expect(total).toHaveAttribute("data-state", "checked");

    await user.click(totalExcludingTax);
    await user.click(total);

    expect(readForm().stripeTotalExcludingTaxRowIsVisible).toBe(false);
    expect(readForm().stripeTotalRowIsVisible).toBe(false);
    expect(screen.getByText("2 rows left out of the PDF")).toBeInTheDocument();
  });

  it("switches off the Stripe Subtotal and tax rows, on by default", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const dialog = await openRowsDialog(user);

    await user.click(
      within(dialog).getByRole("switch", { name: "Show Subtotal in PDF" }),
    );
    await user.click(
      within(dialog).getByRole("switch", { name: "Show VAT in PDF" }),
    );

    expect(readForm().stripeSubtotalRowIsVisible).toBe(false);
    expect(readForm().stripeVatRowsAreVisible).toBe(false);
    // Amount Due always prints, so it has no switch
    expect(within(dialog).getByText("Always in PDF")).toBeInTheDocument();
  });

  it("renames each Stripe totals row from its chip in the dialog, and the card keeps its own names", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const dialog = await openRowsDialog(user);

    await renameFromChip({
      user,
      container: dialog,
      chipName: "Rename the 'Subtotal' label in the PDF",
      label: "Net",
    });
    await renameFromChip({
      user,
      container: dialog,
      chipName: "Rename the 'Amount Due' label in the PDF",
      label: "To pay",
    });

    expect(readForm().subtotalLabel).toBe("Net");
    expect(readForm().amountDueLabel).toBe("To pay");
    // a renamed chip shows its new name
    expect(
      within(dialog).getByRole("button", {
        name: "Rename the 'Net' label in the PDF",
      }),
    ).toBeInTheDocument();

    const totals = screen.getByTestId("total").closest("dl")!;

    // the card keeps "Subtotal" and "Total", whatever the PDF calls them
    expect(within(totals).getByText("Subtotal")).toBeInTheDocument();
    expect(within(totals).getByText("Total")).toBeInTheDocument();
    expect(within(totals).queryByText("Net")).not.toBeInTheDocument();
    expect(within(totals).queryByText("To pay")).not.toBeInTheDocument();
  });

  it("renames the tax from its chip, and an emptied field puts the language's own back", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const dialog = await openRowsDialog(user);

    await user.click(
      within(dialog).getByRole("button", {
        name: "Rename the 'VAT' label in the PDF",
      }),
    );

    const menu = await screen.findByTestId("taxLabelPdfLabelMenu");
    const field = within(menu).getByRole("textbox", {
      name: "Label in the PDF",
    });

    // the default prints from an empty field, as every other label's does
    expect(field).toHaveValue("");
    expect(field).toHaveAttribute("placeholder", "VAT");

    await user.click(within(menu).getByRole("button", { name: "GST" }));

    expect(readForm().taxLabelText).toBe("GST");
    expect(field).toHaveValue("GST");
    expect(
      within(dialog).getByRole("switch", { name: "Show GST in PDF" }),
    ).toBeInTheDocument();

    await user.clear(field);

    // the tax label can't be empty, so the field's emptiness stores the default
    expect(readForm().taxLabelText).toBe("VAT");
    expect(field).toHaveValue("");
  });

  it("suggests total names with the invoice's own tax name", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" overrides={{ taxLabelText: "GST" }} />);

    const dialog = await openRowsDialog(user);

    for (const [target, chipName, suggestion] of [
      ["totalExcludingTax", "Total excluding tax", "Total excl. GST"],
      ["total", "Total", "Total incl. GST"],
    ]) {
      await user.click(
        within(dialog).getByRole("button", {
          name: `Rename the '${chipName}' label in the PDF`,
        }),
      );

      const menu = await screen.findByTestId(`${target}PdfLabelMenu`);

      expect(
        within(menu).getByRole("button", { name: suggestion }),
      ).toBeInTheDocument();
      expect(
        within(menu).queryByRole("button", { name: /VAT/ }),
      ).not.toBeInTheDocument();

      await user.keyboard("{Escape}");
    }
  });

  it.each(["", " VAT "])(
    "opens Edit rows while the items' tax label reads %j, mid-edit",
    async (taxLabelText) => {
      const user = userEvent.setup();

      render(<Harness template="stripe" overrides={{ taxLabelText }} />);

      const dialog = await openRowsDialog(user);

      // the chip settles on the language's default instead of re-rendering forever
      expect(
        within(dialog).getByRole("button", {
          name: "Rename the 'VAT' label in the PDF",
        }),
      ).toBeInTheDocument();
    },
  );

  it("says in a tooltip what Edit rows is for, and keeps it hidden while the dialog is open", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const editRows = screen.getByRole("button", { name: "Edit rows" });

    await user.hover(editRows);

    expect(
      await screen.findByRole("tooltip", {
        name: "Rename or hide totals rows",
      }),
    ).toBeInTheDocument();

    await user.click(editRows);
    await screen.findByRole("dialog", { name: "Totals rows" });

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("says in a tooltip what the Subtotal row adds up", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const dialog = await openRowsDialog(user);
    const subtotal = within(dialog).getByRole("switch", {
      name: "Show Subtotal in PDF",
    });

    await user.hover(within(subtotal.parentElement!).getByText("In PDF"));

    expect(
      await screen.findByRole("tooltip", {
        name: "The items added up before tax.",
      }),
    ).toBeInTheDocument();
  });

  it("opens the parts a new invoice already prints, and keeps the QR code behind a pill", () => {
    render(<Harness />);

    expect(getPart("Payment method")).toBeInTheDocument();
    expect(getPart("Signatures")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "QR code" }),
    ).not.toBeInTheDocument();
    expect(getPill("QR code")).toBeInTheDocument();
  });

  it("opens a saved QR code, and leaves out a payment method the invoice hides and lacks", () => {
    render(
      <Harness
        overrides={{
          qrCodeData: "https://pay.example.com",
          paymentMethod: "",
          paymentMethodFieldIsVisible: false,
        }}
      />,
    );

    expect(getPart("QR code")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "QR code link or text" }),
    ).toHaveValue("https://pay.example.com");
    expect(getPill("Payment method")).toBeInTheDocument();
  });

  it("adds a QR code: opens its card, focuses the field and turns it on in the PDF", async () => {
    const user = userEvent.setup();

    render(<Harness overrides={{ qrCodeIsVisible: false }} />);

    await user.click(getPill("QR code"));

    const field = screen.getByRole("textbox", {
      name: "QR code link or text",
    });

    await vi.waitFor(() => {
      expect(field).toHaveFocus();
    });
    expect(
      within(getPart("QR code")).getByRole("switch", {
        name: "Show QR Code in PDF",
      }),
    ).toBeChecked();
    expect(trackEvent).toHaveBeenCalledWith({ event: "add_qr_code" });
  });

  it.each([
    ["Payment method", "payment method", "payment_method"],
    ["Signatures", "signatures", "signatures"],
  ])(
    "reports removing and adding back the %s with events of their own",
    async (label, removeLabel, eventSuffix) => {
      const user = userEvent.setup();
      render(<Harness />);

      await user.click(
        screen.getByRole("button", { name: `Remove ${removeLabel}` }),
      );
      await user.click(getPill(label));

      expect(vi.mocked(trackEvent).mock.calls).toEqual([
        [{ event: `remove_${eventSuffix}` }],
        [{ event: `add_${eventSuffix}` }],
      ]);
    },
  );

  it("adds a part after the ones already open, where its pill was", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(getPill("QR code"));

    const order = screen.getAllByRole("region").map((region) => {
      return region.getAttribute("aria-label");
    });

    // a new invoice opens payment and signatures in PDF order; the QR code comes last
    expect(order).toEqual([
      "Show in PDF",
      "Payment method",
      "Signatures",
      "QR code",
    ]);
  });

  it("removes the payment method: clears it, hides it and brings back its pill", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(
      screen.getByRole("button", { name: "Remove payment method" }),
    );

    expect(
      screen.queryByRole("region", { name: "Payment method" }),
    ).not.toBeInTheDocument();
    expect(readForm().paymentMethod).toBe("");
    expect(readForm().paymentMethodFieldIsVisible).toBe(false);

    await vi.waitFor(() => {
      expect(getPill("Payment method")).toHaveFocus();
    });
  });

  it("removes the signatures: clears both names, both drawings and both lines", async () => {
    const user = userEvent.setup();
    render(
      <Harness
        overrides={{
          personAuthorizedToReceiveName: "Anna",
          personAuthorizedToIssueName: "Jan",
          personAuthorizedToIssueSignature: SIGNATURE,
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Remove signatures" }));

    expect(readForm()).toMatchObject({
      personAuthorizedToReceiveName: "",
      personAuthorizedToReceiveSignature: "",
      personAuthorizedToReceiveFieldIsVisible: false,
      personAuthorizedToIssueName: "",
      personAuthorizedToIssueSignature: "",
      personAuthorizedToIssueFieldIsVisible: false,
    });
    expect(getPill("Signatures")).toBeInTheDocument();
  });

  it("offers a pad for each signer, and Clear empties a drawn signature", async () => {
    const user = userEvent.setup();
    render(
      <Harness overrides={{ personAuthorizedToIssueSignature: SIGNATURE }} />,
    );

    expect(
      screen.getByRole("img", { name: "Received by signature pad" }),
    ).toBeInTheDocument();
    // only the empty pad prompts to draw
    expect(screen.getAllByText("Draw signature")).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: "Clear Received by signature" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Clear Issued by signature" }),
    );

    expect(readForm().personAuthorizedToIssueSignature).toBe("");
    expect(screen.getAllByText("Draw signature")).toHaveLength(2);
    expect(trackEvent).toHaveBeenCalledWith({
      event: "signature_cleared",
      data: { signer: "issued_by" },
    });
  });

  it("reports a QR code's data once, when the empty field first gets some", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(getPill("QR code"));
    await user.type(
      screen.getByRole("textbox", { name: "QR code link or text" }),
      "https://pay.example.com",
    );

    const dataEvents = vi.mocked(trackEvent).mock.calls.filter(([call]) => {
      return call.event === "qr_code_data_added";
    });

    expect(dataEvents).toEqual([
      [
        {
          event: "qr_code_data_added",
          data: { invoice_template: "default" },
        },
      ],
    ]);
  });

  it("opens the signatures for an invoice that only has a drawn signature", () => {
    render(
      <Harness
        overrides={{
          personAuthorizedToReceiveFieldIsVisible: false,
          personAuthorizedToIssueFieldIsVisible: false,
          personAuthorizedToIssueSignature: SIGNATURE,
        }}
      />,
    );

    expect(getPart("Signatures")).toBeInTheDocument();
  });

  it("offers only the QR code on the Stripe template, which prints no payment method or signatures", () => {
    render(<Harness template="stripe" />);

    expect(
      screen.queryByRole("region", { name: "Payment method" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Signatures" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Payment method" }),
    ).not.toBeInTheDocument();
    expect(getPill("QR code")).toBeInTheDocument();
  });

  it("lists the lines under the total in Edit rows, each with a rename pill", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    // the card names the total as plain text; the pill that renames it is in the dialog
    expect(
      screen.queryByRole("button", {
        name: "Rename the 'Total' label in the PDF",
      }),
    ).not.toBeInTheDocument();

    const dialog = await openRowsDialog(user);

    // the amount to pay goes by the PDF's name, "To pay", which the card calls "Total"
    for (const name of ["To pay", "Paid", "Left to pay", "Amount in words"]) {
      expect(
        within(dialog).getByRole("button", {
          name: `Rename the '${name}' label in the PDF`,
        }),
      ).toBeInTheDocument();
    }
    expect(within(dialog).getByText("Always in PDF")).toBeInTheDocument();
  });

  it("starts with nothing paid, so Left to pay is the whole total", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    const dialog = await openRowsDialog(user);

    expect(within(dialog).getByLabelText("Amount paid")).toHaveValue(null);
    expect(within(dialog).getByTestId("leftToPayAmount")).toHaveTextContent(
      "494.46 EUR",
    );
  });

  it("takes the amount paid off the total for Left to pay", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    const dialog = await openRowsDialog(user);

    await user.type(within(dialog).getByLabelText("Amount paid"), "94.46");

    expect(Number(readForm().paidAmount)).toBe(94.46);
    expect(within(dialog).getByTestId("leftToPayAmount")).toHaveTextContent(
      "400.00 EUR",
    );
  });

  it("writes Left to pay in the invoice's number format", async () => {
    const user = userEvent.setup();

    render(
      <Harness
        numberFormatLocale="de"
        overrides={{ total: 12_494.46, paidAmount: 94.46 }}
      />,
    );

    const dialog = await openRowsDialog(user);

    expect(within(dialog).getByTestId("leftToPayAmount")).toHaveTextContent(
      "12.400,00 EUR",
    );
  });

  it("leaves nothing to pay, not a negative amount, when more than the total was paid", async () => {
    const user = userEvent.setup();

    render(<Harness overrides={{ paidAmount: 1000 }} />);

    const dialog = await openRowsDialog(user);

    expect(within(dialog).getByTestId("leftToPayAmount")).toHaveTextContent(
      "0.00 EUR",
    );
  });

  it("warns under Amount paid while it's more than the total", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    const dialog = await openRowsDialog(user);
    const amountPaid = within(dialog).getByLabelText("Amount paid");

    await user.type(amountPaid, "494.46");

    // paying exactly the total is fine
    expect(
      within(dialog).queryByTestId("paidAmountWarning"),
    ).not.toBeInTheDocument();

    await user.clear(amountPaid);
    await user.type(amountPaid, "500");

    expect(within(dialog).getByTestId("paidAmountWarning")).toHaveTextContent(
      "More than the total of 494.46 EUR.",
    );
    expect(amountPaid).toHaveAccessibleDescription(
      "More than the total of 494.46 EUR.",
    );
    // a warning, not an error: the amount is still stored
    expect(Number(readForm().paidAmount)).toBe(500);
  });
  it("says a paid amount still counts while its line is left out", async () => {
    const user = userEvent.setup();
    const hint = "Left to pay still takes it off the total.";

    render(<Harness overrides={{ paidAmount: 100 }} />);

    const dialog = await openRowsDialog(user);

    expect(within(dialog).queryByText(hint)).not.toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("switch", { name: "Show Paid in PDF" }),
    );

    expect(within(dialog).getByText(hint)).toBeInTheDocument();
  });

  it("offers the Spells out choice only once something is paid", async () => {
    const user = userEvent.setup();

    render(<Harness overrides={{ total: 500 }} />);

    const dialog = await openRowsDialog(user);

    // with nothing paid, both amounts are the total, so there is nothing to pick
    expect(
      within(dialog).queryByRole("group", { name: "Spells out" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByTestId("amountInWordsPreview"),
    ).toHaveTextContent(/^five hundred EUR\s00\/100$/);

    await user.type(within(dialog).getByLabelText("Amount paid"), "100");

    expect(
      within(dialog).getByRole("group", { name: "Spells out" }),
    ).toBeInTheDocument();
  });

  it("spells out the total by default, and what's left once picked", async () => {
    const user = userEvent.setup();

    render(<Harness overrides={{ total: 500, paidAmount: 100 }} />);

    const dialog = await openRowsDialog(user);
    const spellsOut = within(dialog).getByRole("group", { name: "Spells out" });

    expect(
      within(spellsOut).getByRole("radio", { name: "To pay" }),
    ).toBeChecked();
    expect(
      within(dialog).getByTestId("amountInWordsPreview"),
    ).toHaveTextContent(/^five hundred EUR\s00\/100$/);

    await user.click(
      within(spellsOut).getByRole("radio", { name: "Left to pay" }),
    );

    expect(readForm().amountInWordsSource).toBe("leftToPay");
    expect(
      within(dialog).getByTestId("amountInWordsPreview"),
    ).toHaveTextContent(/^four hundred EUR\s00\/100$/);
  });

  it("opens Edit rows with the dialog focused, so no pill's tooltip pops up", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    const dialog = await openRowsDialog(user);

    expect(dialog).toHaveFocus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("leaves a line out of the PDF from Edit rows, and the card counts it", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    expect(screen.getByTestId("paymentRowsHiddenCount")).toBeEmptyDOMElement();

    const dialog = await openRowsDialog(user);

    await user.click(
      within(dialog).getByRole("switch", { name: "Show Paid in PDF" }),
    );
    await user.click(
      within(dialog).getByRole("switch", { name: "Show Left to pay in PDF" }),
    );

    expect(readForm().paidRowIsVisible).toBe(false);
    expect(readForm().leftToPayRowIsVisible).toBe(false);
    expect(readForm().amountInWordsRowIsVisible).toBe(true);
    expect(screen.getByTestId("paymentRowsHiddenCount")).toHaveTextContent(
      "2 rows left out of the PDF",
    );
  });

  it("renames a line under the total from its pill in Edit rows", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    const dialog = await openRowsDialog(user);

    await user.click(
      within(dialog).getByRole("button", {
        name: "Rename the 'Paid' label in the PDF",
      }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Amount paid" }),
    );

    expect(readForm().paidLabel).toBe("Amount paid");
  });

  it("leaves the default template's payment lines out of the Stripe Edit rows", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const dialog = await openRowsDialog(user);

    expect(
      within(dialog).queryByRole("switch", { name: "Show Paid in PDF" }),
    ).not.toBeInTheDocument();
  });
});
