import { describe, expect, it } from "vitest";

import { getDefaultPdfLabel, getPdfLabel } from "../pdf-labels";

const NO_TYPED_LABELS = {
  sellerHeadingLabel: "",
  buyerHeadingLabel: "",
  amountDueLabel: "",
  dueDateLabel: "",
};

describe("getPdfLabel", () => {
  it("prints each template's own labels when none was typed", () => {
    const invoiceData = { ...NO_TYPED_LABELS, language: "en" } as const;

    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "amountDue",
      }),
    ).toBe("To pay");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "dueDate",
      }),
    ).toBe("Payment date");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        label: "amountDue",
      }),
    ).toBe("Amount Due");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        label: "dueDate",
      }),
    ).toBe("Date due");
  });

  it("uses a typed label, trimmed, in either template", () => {
    for (const template of ["default", "stripe"] as const) {
      expect(
        getPdfLabel({
          invoiceData: {
            language: "pl",
            template,
            ...NO_TYPED_LABELS,
            amountDueLabel: " Balance due ",
          },
          label: "amountDue",
        }),
      ).toBe("Balance due");
    }
  });
});

describe("getPdfLabel for the seller and buyer headings", () => {
  it("prints each template's own headings when none was typed", () => {
    const invoiceData = { ...NO_TYPED_LABELS, language: "en" } as const;

    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "seller",
      }),
    ).toBe("Seller");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "buyer",
      }),
    ).toBe("Buyer");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        label: "buyer",
      }),
    ).toBe("Bill to");
  });

  it("uses typed headings", () => {
    const invoiceData = {
      ...NO_TYPED_LABELS,
      language: "de",
      template: "default",
      sellerHeadingLabel: "From",
      buyerHeadingLabel: " Bill to ",
    } as const;

    expect(getPdfLabel({ invoiceData, label: "seller" })).toBe("From");
    expect(getPdfLabel({ invoiceData, label: "buyer" })).toBe("Bill to");
  });
});

describe("getDefaultPdfLabel", () => {
  it("follows the invoice language", () => {
    expect(
      getDefaultPdfLabel({
        invoiceData: { language: "pl", template: "default" },
        label: "amountDue",
      }),
    ).toMatchInlineSnapshot(`"Razem do zapłaty"`);
  });
});
