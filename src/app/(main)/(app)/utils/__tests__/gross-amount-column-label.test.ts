import { describe, expect, it } from "vitest";

import {
  getDefaultGrossAmountColumnLabel,
  getGrossAmountColumnLabels,
} from "../gross-amount-column-label";

describe("getGrossAmountColumnLabels", () => {
  it("prints the language's own headings when none was typed", () => {
    expect(
      getGrossAmountColumnLabels({
        language: "en",
        taxLabelText: "VAT",
        grossAmountColumnLabel: "",
      }),
    ).toEqual({ itemsTable: "Gross amount", vatSummary: "Gross" });
  });

  it("keeps the translation for another language", () => {
    const labels = getGrossAmountColumnLabels({
      language: "fr",
      taxLabelText: "TVA",
      grossAmountColumnLabel: "",
    });

    expect(labels).toEqual({ itemsTable: "Total TTC", vatSummary: "TTC" });
  });

  it("passes the custom tax label to the languages that name it", () => {
    const labels = getGrossAmountColumnLabels({
      language: "uk",
      taxLabelText: "ПДФО",
      grossAmountColumnLabel: "",
    });

    expect(labels).toEqual({ itemsTable: "Сума з ПДФО", vatSummary: "З ПДФО" });
  });

  it("uses a typed heading for both tables, trimmed", () => {
    expect(
      getGrossAmountColumnLabels({
        language: "pl",
        taxLabelText: "VAT",
        grossAmountColumnLabel: "  Amount incl. VAT ",
      }),
    ).toEqual({
      itemsTable: "Amount incl. VAT",
      vatSummary: "Amount incl. VAT",
    });
  });

  it("treats a heading of only spaces as none", () => {
    expect(
      getGrossAmountColumnLabels({
        language: "en",
        taxLabelText: "VAT",
        grossAmountColumnLabel: "   ",
      }).itemsTable,
    ).toBe("Gross amount");
  });
});

describe("getDefaultGrossAmountColumnLabel", () => {
  it("drops the PDF's break marks and line breaks", () => {
    // the Polish heading is `Kwo|ta\n brut|to` in the catalog
    expect(
      getDefaultGrossAmountColumnLabel({ language: "pl", taxLabelText: "VAT" }),
    ).toBe("Kwota brutto");
  });

  it("matches the English heading", () => {
    expect(
      getDefaultGrossAmountColumnLabel({ language: "en", taxLabelText: "VAT" }),
    ).toBe("Gross amount");
  });
});
