import { describe, expect, it } from "vitest";

import { formatAmount } from "../format-amount";
import { getLeftToPay, isPaidOverTotal } from "../get-left-to-pay";

describe("getLeftToPay", () => {
  it("is the whole total when nothing was paid", () => {
    expect(getLeftToPay({ total: 4800, paidAmount: undefined })).toBe(4800);
    expect(getLeftToPay({ total: 1.01, paidAmount: undefined })).toBe(1.01);
  });

  it("takes the paid amount off the total", () => {
    expect(getLeftToPay({ total: 4800, paidAmount: 1800 })).toBe(3000);
    expect(getLeftToPay({ total: 0.3, paidAmount: 0.1 })).toBe(0.2);
  });

  it("reads amounts the form still holds as typed text", () => {
    expect(getLeftToPay({ total: "4800", paidAmount: "1800.50" })).toBe(2999.5);
    expect(getLeftToPay({ total: 4800, paidAmount: "" })).toBe(4800);
  });

  it("never goes below zero when more than the total was paid", () => {
    expect(getLeftToPay({ total: 100, paidAmount: 250 })).toBe(0);
  });

  it("rounds a half-cent total the way the PDF prints it", () => {
    // 1.005 is stored just under itself, so `Math.round(x * 100)` gives 1.00 while the
    // PDF prints the total as 1.01
    const leftToPay = getLeftToPay({ total: 1.005, paidAmount: undefined });

    expect(leftToPay).toBe(1.01);
    expect(formatAmount({ amount: leftToPay, numberFormatLocale: "en" })).toBe(
      formatAmount({ amount: 1.005, numberFormatLocale: "en" }),
    );
  });

  it("takes off a sub-cent payment as the cent the PDF prints for it", () => {
    // Paid prints as 0.01, so Left to pay must be 0.99 for the lines to add up
    expect(formatAmount({ amount: 0.005, numberFormatLocale: "en" })).toBe(
      "0.01",
    );
    expect(getLeftToPay({ total: 1, paidAmount: 0.005 })).toBe(0.99);
  });
});

describe("isPaidOverTotal", () => {
  it("is false for nothing paid, part of the total or exactly the total", () => {
    expect(isPaidOverTotal({ total: 100, paidAmount: undefined })).toBe(false);
    expect(isPaidOverTotal({ total: 100, paidAmount: 40 })).toBe(false);
    expect(isPaidOverTotal({ total: 100, paidAmount: "100" })).toBe(false);
  });

  it("is true once more than the total was paid", () => {
    expect(isPaidOverTotal({ total: 100, paidAmount: 100.01 })).toBe(true);
    expect(isPaidOverTotal({ total: 4800, paidAmount: 20_000 })).toBe(true);
  });

  it("compares to the cent, as the PDF prints both", () => {
    // 100.004 prints as 100.00, the same as the total
    expect(isPaidOverTotal({ total: 100, paidAmount: 100.004 })).toBe(false);
  });
});
