import { describe, expect, it } from "vitest";

import { getDefaultPaymentLabel, getPaymentLabel } from "../payment-labels";

const NO_TYPED_LABELS = { amountDueLabel: "", dueDateLabel: "" };

describe("getPaymentLabel", () => {
  it("prints each template's own labels when none was typed", () => {
    const invoiceData = { ...NO_TYPED_LABELS, language: "en" } as const;

    expect(
      getPaymentLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "amountDue",
      }),
    ).toBe("To pay");
    expect(
      getPaymentLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "dueDate",
      }),
    ).toBe("Payment date");
    expect(
      getPaymentLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        label: "amountDue",
      }),
    ).toBe("Amount Due");
    expect(
      getPaymentLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        label: "dueDate",
      }),
    ).toBe("Date due");
  });

  it("uses a typed label, trimmed, in either template", () => {
    for (const template of ["default", "stripe"] as const) {
      expect(
        getPaymentLabel({
          invoiceData: {
            language: "pl",
            template,
            amountDueLabel: " Balance due ",
            dueDateLabel: "",
          },
          label: "amountDue",
        }),
      ).toBe("Balance due");
    }
  });
});

describe("getDefaultPaymentLabel", () => {
  it("follows the invoice language", () => {
    expect(
      getDefaultPaymentLabel({
        invoiceData: { language: "pl", template: "default" },
        label: "amountDue",
      }),
    ).toMatchInlineSnapshot(`"Razem do zapłaty"`);
  });
});
