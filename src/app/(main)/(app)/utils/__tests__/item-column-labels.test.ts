import { describe, expect, it } from "vitest";

import {
  getAmountColumnLabels,
  getDefaultItemColumnLabel,
  getFieldColumnLabel,
  getDefaultVatSummaryColumnLabel,
} from "../item-column-labels";

const NO_TYPED_HEADINGS = {
  nameColumnLabel: "",
  quantityColumnLabel: "",
  unitColumnLabel: "",
  unitPriceColumnLabel: "",
  netAmountColumnLabel: "",
  vatAmountColumnLabel: "",
  grossAmountColumnLabel: "",
  stripeAmountColumnLabel: "",
};

describe("getAmountColumnLabels", () => {
  it("prints the language's own headings when none was typed", () => {
    const invoiceData = {
      ...NO_TYPED_HEADINGS,
      language: "en",
      taxLabelText: "VAT",
    } as const;

    expect(getAmountColumnLabels({ invoiceData, column: "net" })).toEqual({
      itemsTable: "Net\n Amount",
      vatSummary: "Net",
    });
    expect(getAmountColumnLabels({ invoiceData, column: "vat" })).toEqual({
      itemsTable: "VAT Amount",
      vatSummary: "VAT",
    });
    expect(getAmountColumnLabels({ invoiceData, column: "gross" })).toEqual({
      itemsTable: "Gross amount",
      vatSummary: "Gross",
    });
  });

  it("keeps the translation for another language", () => {
    const labels = getAmountColumnLabels({
      invoiceData: {
        ...NO_TYPED_HEADINGS,
        language: "fr",
        taxLabelText: "TVA",
      },
      column: "gross",
    });

    expect(labels).toEqual({ itemsTable: "Total TTC", vatSummary: "TTC" });
  });

  it("passes the custom tax label to the languages that name it", () => {
    const labels = getAmountColumnLabels({
      invoiceData: {
        ...NO_TYPED_HEADINGS,
        language: "uk",
        taxLabelText: "ПДФО",
      },
      column: "gross",
    });

    expect(labels).toEqual({ itemsTable: "Сума з ПДФО", vatSummary: "З ПДФО" });
  });

  it("names the tax column by the tax label", () => {
    expect(
      getAmountColumnLabels({
        invoiceData: {
          ...NO_TYPED_HEADINGS,
          language: "en",
          taxLabelText: "GST",
        },
        column: "vat",
      }),
    ).toEqual({ itemsTable: "GST Amount", vatSummary: "GST" });
  });

  it("uses each column's typed heading for both tables, trimmed", () => {
    const invoiceData = {
      language: "pl",
      taxLabelText: "VAT",
      netAmountColumnLabel: " Subtotal ",
      vatAmountColumnLabel: "Tax",
      grossAmountColumnLabel: "  Amount incl. VAT ",
    } as const;

    expect(getAmountColumnLabels({ invoiceData, column: "net" })).toEqual({
      itemsTable: "Subtotal",
      vatSummary: "Subtotal",
    });
    expect(getAmountColumnLabels({ invoiceData, column: "vat" })).toEqual({
      itemsTable: "Tax",
      vatSummary: "Tax",
    });
    expect(getAmountColumnLabels({ invoiceData, column: "gross" })).toEqual({
      itemsTable: "Amount incl. VAT",
      vatSummary: "Amount incl. VAT",
    });
  });

  it("leaves the other columns alone when one is renamed", () => {
    const invoiceData = {
      ...NO_TYPED_HEADINGS,
      language: "en",
      taxLabelText: "VAT",
      netAmountColumnLabel: "Subtotal",
    } as const;

    expect(
      getAmountColumnLabels({ invoiceData, column: "gross" }).itemsTable,
    ).toBe("Gross amount");
  });

  it("treats a heading of only spaces as none", () => {
    expect(
      getAmountColumnLabels({
        invoiceData: {
          ...NO_TYPED_HEADINGS,
          language: "en",
          taxLabelText: "VAT",
          grossAmountColumnLabel: "   ",
        },
        column: "gross",
      }).itemsTable,
    ).toBe("Gross amount");
  });
});

describe("getDefaultItemColumnLabel", () => {
  it("drops the PDF's break marks and line breaks", () => {
    // the Polish headings are `Kwo|ta\n net|to` and `Kwo|ta\n brut|to` in the catalog
    const invoiceData = {
      language: "pl",
      template: "default",
      taxLabelText: "VAT",
    } as const;

    expect(getDefaultItemColumnLabel({ invoiceData, column: "net" })).toBe(
      "Kwota netto",
    );
    expect(getDefaultItemColumnLabel({ invoiceData, column: "gross" })).toBe(
      "Kwota brutto",
    );
  });

  it("matches the English headings", () => {
    const invoiceData = {
      language: "en",
      template: "default",
      taxLabelText: "VAT",
    } as const;

    expect(getDefaultItemColumnLabel({ invoiceData, column: "net" })).toBe(
      "Net Amount",
    );
    expect(getDefaultItemColumnLabel({ invoiceData, column: "vat" })).toBe(
      "VAT Amount",
    );
    expect(getDefaultItemColumnLabel({ invoiceData, column: "gross" })).toBe(
      "Gross amount",
    );
  });
});

describe("getFieldColumnLabel", () => {
  it("prints each template's own headings when none was typed", () => {
    const invoiceData = {
      ...NO_TYPED_HEADINGS,
      language: "en",
      taxLabelText: "VAT",
    } as const;

    expect(
      getFieldColumnLabel({
        invoiceData: { ...invoiceData, template: "default" },
        column: "quantity",
      }),
    ).toBe("Amount");
    expect(
      getFieldColumnLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        column: "quantity",
      }),
    ).toBe("Qty");
    expect(
      getFieldColumnLabel({
        invoiceData: { ...invoiceData, template: "stripe" },
        column: "name",
      }),
    ).toBe("Description");
  });

  it("uses a typed heading, trimmed, in either template", () => {
    for (const template of ["default", "stripe"] as const) {
      expect(
        getFieldColumnLabel({
          invoiceData: {
            ...NO_TYPED_HEADINGS,
            language: "de",
            template,
            taxLabelText: "MwSt.",
            unitPriceColumnLabel: "  Rate ",
          },
          column: "unitPrice",
        }),
      ).toBe("Rate");
    }
  });
});

describe("getDefaultItemColumnLabel for an item's own fields", () => {
  it("drops the break marks from the default template's name heading", () => {
    expect(
      getDefaultItemColumnLabel({
        invoiceData: {
          language: "en",
          template: "default",
          taxLabelText: "VAT",
        },
        column: "name",
      }),
    ).toBe("Name of goods/service");
  });
});

describe("the Stripe template's Amount column", () => {
  it("prints the template's own heading, or the typed one", () => {
    const invoiceData = {
      ...NO_TYPED_HEADINGS,
      language: "en",
      template: "stripe",
      taxLabelText: "VAT",
    } as const;

    expect(getFieldColumnLabel({ invoiceData, column: "stripeAmount" })).toBe(
      "Amount",
    );
    expect(
      getFieldColumnLabel({
        invoiceData: { ...invoiceData, stripeAmountColumnLabel: " Subtotal " },
        column: "stripeAmount",
      }),
    ).toBe("Subtotal");
  });

  it("keeps apart from the gross amount heading", () => {
    const invoiceData = {
      ...NO_TYPED_HEADINGS,
      grossAmountColumnLabel: "Amount incl. VAT",
      language: "en",
      template: "stripe",
      taxLabelText: "VAT",
    } as const;

    expect(getFieldColumnLabel({ invoiceData, column: "stripeAmount" })).toBe(
      "Amount",
    );
  });
});

describe("getDefaultVatSummaryColumnLabel", () => {
  it("gives the summary's short headings, the tax one named by the tax label", () => {
    const invoiceData = { language: "en", taxLabelText: "GST" } as const;

    expect(
      getDefaultVatSummaryColumnLabel({ invoiceData, column: "net" }),
    ).toBe("Net");
    expect(
      getDefaultVatSummaryColumnLabel({ invoiceData, column: "vat" }),
    ).toBe("GST");
    expect(
      getDefaultVatSummaryColumnLabel({ invoiceData, column: "gross" }),
    ).toBe("Gross");
  });
});
