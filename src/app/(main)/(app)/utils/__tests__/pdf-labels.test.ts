import { describe, expect, it } from "vitest";

import {
  getBankDetailLabel,
  getDefaultPdfLabel,
  getEmailLabel,
  getPdfLabel,
} from "../pdf-labels";

const NO_TYPED_LABELS = {
  sellerHeadingLabel: "",
  buyerHeadingLabel: "",
  amountDueLabel: "",
  paidLabel: "",
  leftToPayLabel: "",
  amountInWordsLabel: "",
  dueDateLabel: "",
  dateOfIssueLabel: "",
  personAuthorizedToReceiveLabel: "",
  personAuthorizedToIssueLabel: "",
  invoiceNumberLabel: "",
  itemNumberColumnLabel: "",
  vatSummaryRateLabel: "",
  vatSummaryTotalLabel: "",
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

describe("getPdfLabel for the issue date and signature captions", () => {
  it("prints each template's own wording when none was typed", () => {
    const invoiceData = { ...NO_TYPED_LABELS, language: "pl" } as const;

    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "dateOfIssue",
      }),
    ).toBe("Data wystawienia");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "personAuthorizedToReceive",
      }),
    ).toBe("Osoba upoważniona do odbioru");
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, template: "default" },
        label: "personAuthorizedToIssue",
      }),
    ).toBe("Osoba upoważniona do wystawienia");
  });

  it("uses typed wording, trimmed", () => {
    const invoiceData = {
      ...NO_TYPED_LABELS,
      language: "en",
      template: "default",
      dateOfIssueLabel: " Invoice date ",
      personAuthorizedToReceiveLabel: "Accepted by",
      personAuthorizedToIssueLabel: "Authorized signature",
    } as const;

    expect(getPdfLabel({ invoiceData, label: "dateOfIssue" })).toBe(
      "Invoice date",
    );
    expect(
      getPdfLabel({ invoiceData, label: "personAuthorizedToReceive" }),
    ).toBe("Accepted by");
    expect(getPdfLabel({ invoiceData, label: "personAuthorizedToIssue" })).toBe(
      "Authorized signature",
    );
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

describe("getPdfLabel for the lines under the amount to pay", () => {
  it("prints the language's labels when none was typed", () => {
    const invoiceData = {
      ...NO_TYPED_LABELS,
      language: "pl",
      template: "default",
    } as const;

    expect(getPdfLabel({ invoiceData, label: "paid" })).toBe("Wpłacono");
    expect(getPdfLabel({ invoiceData, label: "leftToPay" })).toBe(
      "Pozostało do zapłaty",
    );
    expect(getPdfLabel({ invoiceData, label: "amountInWords" })).toBe(
      "Kwota słownie",
    );
  });

  it("uses typed labels, trimmed", () => {
    const invoiceData = {
      ...NO_TYPED_LABELS,
      language: "en",
      template: "default",
      paidLabel: " Amount paid ",
      leftToPayLabel: "Balance due",
      amountInWordsLabel: "In words",
    } as const;

    expect(getPdfLabel({ invoiceData, label: "paid" })).toBe("Amount paid");
    expect(getPdfLabel({ invoiceData, label: "leftToPay" })).toBe(
      "Balance due",
    );
    expect(getPdfLabel({ invoiceData, label: "amountInWords" })).toBe(
      "In words",
    );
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

describe("getBankDetailLabel", () => {
  it("prints the PDF language's labels when none was typed", () => {
    const seller = { accountNumberLabelText: "", swiftBicLabelText: "" };

    expect(
      getBankDetailLabel({ seller, language: "en", detail: "accountNumber" }),
    ).toBe("Account Number");
    expect(
      getBankDetailLabel({ seller, language: "en", detail: "swiftBic" }),
    ).toBe("SWIFT/BIC number");
    expect(
      getBankDetailLabel({ seller, language: "pl", detail: "accountNumber" }),
    ).toBe("Nr konta");
  });

  it("uses the seller's typed label, trimmed, in any language", () => {
    const seller = {
      accountNumberLabelText: " IBAN ",
      swiftBicLabelText: "Sort code",
    };

    expect(
      getBankDetailLabel({ seller, language: "de", detail: "accountNumber" }),
    ).toBe("IBAN");
    expect(
      getBankDetailLabel({ seller, language: "de", detail: "swiftBic" }),
    ).toBe("Sort code");
  });

  it("falls back to the default for a seller saved before the labels existed", () => {
    expect(
      getBankDetailLabel({ seller: {}, language: "en", detail: "swiftBic" }),
    ).toBe("SWIFT/BIC number");
    expect(
      getBankDetailLabel({
        seller: { swiftBicLabelText: "   " },
        language: "en",
        detail: "swiftBic",
      }),
    ).toBe("SWIFT/BIC number");
  });
});

describe("getEmailLabel", () => {
  it("prints the PDF language's label when none was typed", () => {
    expect(
      getEmailLabel({ party: "seller", contact: {}, language: "en" }),
    ).toBe("e-mail");
    expect(
      getEmailLabel({
        party: "buyer",
        contact: { emailLabelText: "  " },
        language: "en",
      }),
    ).toBe("e-mail");
  });

  it("uses the seller's or buyer's typed label, trimmed", () => {
    expect(
      getEmailLabel({
        party: "buyer",
        contact: { emailLabelText: " Contact " },
        language: "de",
      }),
    ).toBe("Contact");
  });
});

describe("invoice number label", () => {
  it("prints the Stripe template's label, or the typed one", () => {
    const invoiceData = {
      ...NO_TYPED_LABELS,
      language: "en",
      template: "stripe",
    } as const;

    expect(getPdfLabel({ invoiceData, label: "invoiceNumber" })).toBe(
      "Invoice number",
    );
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, invoiceNumberLabel: " Invoice # " },
        label: "invoiceNumber",
      }),
    ).toBe("Invoice #");
  });
});

describe("number column and VAT summary labels", () => {
  const invoiceData = {
    ...NO_TYPED_LABELS,
    language: "en",
    template: "default",
  } as const;

  it("prints the PDF language's headings, the rate named by the tax label", () => {
    expect(getPdfLabel({ invoiceData, label: "itemNumber" })).toBe("No");
    expect(getPdfLabel({ invoiceData, label: "vatSummaryRate" })).toBe(
      "VAT rate",
    );
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, taxLabelText: "GST" },
        label: "vatSummaryRate",
      }),
    ).toBe("GST rate");
    expect(getPdfLabel({ invoiceData, label: "vatSummaryTotal" })).toBe(
      "Total",
    );
    expect(
      getPdfLabel({
        invoiceData: { ...invoiceData, language: "pl" },
        label: "itemNumber",
      }),
    ).toBe("lp.");
  });

  it("uses the typed labels, trimmed", () => {
    const renamed = {
      ...invoiceData,
      itemNumberColumnLabel: " # ",
      vatSummaryRateLabel: "Rate",
      vatSummaryTotalLabel: " Sum ",
    };

    expect(getPdfLabel({ invoiceData: renamed, label: "itemNumber" })).toBe(
      "#",
    );
    expect(getPdfLabel({ invoiceData: renamed, label: "vatSummaryRate" })).toBe(
      "Rate",
    );
    expect(
      getPdfLabel({ invoiceData: renamed, label: "vatSummaryTotal" }),
    ).toBe("Sum");
  });

  it("gives the rate heading's default with the invoice's tax label", () => {
    expect(
      getDefaultPdfLabel({
        invoiceData: {
          language: "en",
          template: "default",
          taxLabelText: "GST",
        },
        label: "vatSummaryRate",
      }),
    ).toBe("GST rate");
  });
});
