import { describe, expect, it } from "vitest";

import {
  getCollapsedItemDiscount,
  getCollapsedItemLine,
  getItemErrorMessages,
} from "../collapsed-item-summary";

const BASE = {
  taxLabelText: "VAT",
  currency: "EUR",
  numberFormatLocale: "en",
  template: "stripe",
} as const;

describe("getCollapsedItemLine", () => {
  it("writes quantity, unit, price and tax rate", () => {
    expect(
      getCollapsedItemLine({
        ...BASE,
        amount: 6,
        unit: "hours",
        netPrice: 45,
        vat: 23,
      }),
    ).toBe("6 hours × €45.00 · VAT 23%");
  });

  it("leaves out an empty unit and reads string values from inputs", () => {
    expect(
      getCollapsedItemLine({
        ...BASE,
        amount: "1.5",
        unit: "  ",
        netPrice: "1000",
        vat: "8",
      }),
    ).toBe("1.5 × €1,000.00 · VAT 8%");
  });

  it("prints a text rate as typed, with the invoice's tax name", () => {
    expect(
      getCollapsedItemLine({
        ...BASE,
        taxLabelText: "GST",
        amount: 1,
        unit: "month",
        netPrice: 29,
        vat: "NP",
      }),
    ).toBe("1 month × €29.00 · GST NP");
  });

  it("drops the tax part when the rate is empty", () => {
    expect(
      getCollapsedItemLine({
        ...BASE,
        amount: 1,
        unit: "pcs",
        netPrice: 10,
        vat: "",
      }),
    ).toBe("1 pcs × €10.00");
  });
});

describe("getCollapsedItemDiscount", () => {
  const MONEY = {
    currency: "EUR",
    numberFormatLocale: "en",
    template: "stripe",
  } as const;

  it("shows nothing when the discount takes nothing off", () => {
    expect(
      getCollapsedItemDiscount({
        ...MONEY,
        discountType: "percentage",
        discountValue: 0,
        discountLabel: "",
        discountAmount: 0,
        amount: 1,
        netPrice: 100,
      }),
    ).toBeNull();
  });

  it("names a percentage and the money it takes off", () => {
    expect(
      getCollapsedItemDiscount({
        ...MONEY,
        discountType: "percentage",
        discountValue: "12.5",
        discountLabel: "  ",
        discountAmount: 250,
        amount: "2",
        netPrice: "1000",
      }),
    ).toEqual({
      label: "Discount",
      rate: "12.5%",
      amount: "\u2212€250.00",
    });
  });

  it("uses the item's own label and leaves the rate out of a fixed amount", () => {
    expect(
      getCollapsedItemDiscount({
        ...MONEY,
        discountType: "amount",
        discountValue: 50,
        discountLabel: "Charitable donation",
        discountAmount: 50,
        amount: 1,
        netPrice: 500,
      }),
    ).toEqual({
      label: "Charitable donation",
      rate: null,
      amount: "\u2212€50.00",
    });
  });

  // the totals don't recalculate while another item has an error, so a removed discount
  // keeps its old amount for a while
  it("shows nothing while the calculated amount lags behind the fields", () => {
    expect(
      getCollapsedItemDiscount({
        ...MONEY,
        discountType: "percentage",
        discountValue: 0,
        discountLabel: "",
        discountAmount: 200,
        amount: 2,
        netPrice: 1000,
      }),
    ).toBeNull();

    expect(
      getCollapsedItemDiscount({
        ...MONEY,
        discountType: "percentage",
        discountValue: 20,
        discountLabel: "",
        discountAmount: 200,
        amount: 2,
        netPrice: 1000,
      }),
    ).toBeNull();
  });

  it("formats the rate in the invoice's number format", () => {
    expect(
      getCollapsedItemDiscount({
        currency: "EUR",
        numberFormatLocale: "pl",
        template: "default",
        discountType: "percentage",
        discountValue: 10,
        discountLabel: "",
        discountAmount: 200,
        amount: 2,
        netPrice: 1000,
      }),
    ).toEqual({
      label: "Discount",
      rate: "10%",
      amount: expect.stringMatching(/^\u2212200,00\sEUR$/u),
    });
  });
});

describe("getItemErrorMessages", () => {
  it("returns nothing for an item without errors", () => {
    expect(getItemErrorMessages(undefined)).toEqual([]);
    expect(getItemErrorMessages({})).toEqual([]);
  });

  it("lists every field's message in field order", () => {
    expect(
      getItemErrorMessages({
        name: { type: "too_small", message: "Name is required" },
        netPrice: { type: "custom", message: "Unit price must be a number" },
      }),
    ).toEqual(["Name is required", "Unit price must be a number"]);
  });

  it("includes nested errors once, and doesn't walk into the field's element", () => {
    expect(
      getItemErrorMessages({
        extraCustomColumnValues: [
          { type: "too_big", message: "Too long", ref: { name: "x" } },
          { type: "too_big", message: "Too long" },
        ],
      }),
    ).toEqual(["Too long"]);
  });
});
