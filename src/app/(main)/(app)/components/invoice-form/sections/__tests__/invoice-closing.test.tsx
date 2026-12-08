// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import type { InvoiceData } from "@/app/schema";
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
}

function Harness({ overrides, template = "default" }: HarnessProps) {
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
        numberFormatLocale="en"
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

/** Opens the Stripe totals' "Edit rows" dialog and returns it. */
async function openRowsDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Edit rows" }));

  return await screen.findByRole("dialog", { name: "Rows in the PDF" });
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

  it("totals the items' net and tax amounts beside the invoice total", () => {
    render(<Harness />);

    // two mock items of 201.00 net and 46.23 VAT each
    expect(screen.getByTestId("totalNetAmount")).toHaveTextContent(
      "402.00 EUR",
    );
    expect(screen.getByTestId("totalVatAmount")).toHaveTextContent("92.46 EUR");
    expect(screen.getByTestId("total")).toHaveTextContent("494.46 EUR");
  });

  it("offers no Edit rows button outside the Stripe template", () => {
    render(<Harness />);

    expect(
      screen.queryByRole("button", { name: "Edit rows" }),
    ).not.toBeInTheDocument();
  });

  it("lists the Stripe PDF's totals rows, each with a rename chip", () => {
    render(<Harness template="stripe" />);

    // the mock items carry a 23% rate, so the PDF prints the tax rows too
    for (const name of [
      "Subtotal",
      "Total excluding tax",
      "Total",
      "Amount Due",
    ]) {
      expect(
        screen.getByRole("button", {
          name: `Rename the '${name}' label in the PDF`,
        }),
      ).toBeInTheDocument();
    }
    expect(screen.getByTestId("totalNetAmount")).toHaveTextContent("402.00");
    expect(screen.getByTestId("totalVatAmount")).toHaveTextContent("92.46");
    expect(screen.getByTestId("total")).toHaveTextContent("494.46");
  });

  it("leaves out Total excluding tax when no item has a tax rate, as the PDF does", async () => {
    const user = userEvent.setup();

    render(
      <Harness
        template="stripe"
        overrides={{
          items: [{ ...MOCK_INVOICE_ITEM_DATA, vat: "NP", vatAmount: 0 }],
        }}
      />,
    );

    expect(screen.queryByTestId("totalVatAmount")).not.toBeInTheDocument();

    const dialog = await openRowsDialog(user);

    expect(
      within(dialog).queryByRole("switch", {
        name: "Show Total excluding tax in PDF",
      }),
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

  it("drops a switched-off row from the totals card, as from the PDF", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    expect(screen.getByTestId("totalNetAmount")).toBeInTheDocument();

    const dialog = await openRowsDialog(user);

    await user.click(
      within(dialog).getByRole("switch", { name: "Show Subtotal in PDF" }),
    );
    await user.click(
      within(dialog).getByRole("switch", { name: "Show VAT in PDF" }),
    );

    expect(readForm().stripeSubtotalRowIsVisible).toBe(false);
    expect(readForm().stripeVatRowsAreVisible).toBe(false);
    expect(screen.queryByTestId("totalNetAmount")).not.toBeInTheDocument();
    expect(screen.queryByTestId("totalVatAmount")).not.toBeInTheDocument();
    // Amount Due always prints
    expect(screen.getByTestId("total")).toHaveTextContent("494.46");
  });

  it("toggles a row's switch from its name in the dialog", async () => {
    const user = userEvent.setup();

    render(<Harness template="stripe" />);

    const dialog = await openRowsDialog(user);

    await user.click(within(dialog).getByText("Subtotal"));

    expect(
      within(dialog).getByRole("switch", { name: "Show Subtotal in PDF" }),
    ).not.toBeChecked();
    expect(readForm().stripeSubtotalRowIsVisible).toBe(false);
  });

  it("names each row in the dialog as the PDF prints it, and explains its switch", async () => {
    const user = userEvent.setup();

    render(
      <Harness template="stripe" overrides={{ totalLabel: "Gross total" }} />,
    );

    const dialog = await openRowsDialog(user);
    const total = within(dialog).getByRole("switch", {
      name: "Show Gross total in PDF",
    });

    expect(within(dialog).getByText("Always in PDF")).toBeInTheDocument();

    await user.hover(within(total.parentElement!).getByText("In PDF"));

    expect(
      await screen.findByRole("tooltip", {
        name: "Show the Gross total row in the PDF. It always matches Amount Due.",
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
    expect(order).toEqual(["Payment method", "Signatures", "QR code"]);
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
});
