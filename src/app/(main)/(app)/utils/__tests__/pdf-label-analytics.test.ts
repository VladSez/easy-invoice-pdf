import { describe, expect, it } from "vitest";

import { getPdfLabelChangeEvent } from "../pdf-label-analytics";

const BASE = {
  target: "accountNumber",
  suggestions: ["Account Number", "IBAN", "Bank account"],
  language: "en",
  isPhone: true,
};

describe("getPdfLabelChangeEvent", () => {
  it("reports nothing when the label ends where it started", () => {
    expect(
      getPdfLabelChangeEvent({
        ...BASE,
        labelAtOpen: "IBAN",
        labelAtClose: " IBAN ",
      }),
    ).toBeNull();
  });

  it("names a picked suggestion", () => {
    expect(
      getPdfLabelChangeEvent({
        ...BASE,
        labelAtOpen: "",
        labelAtClose: "IBAN",
      }),
    ).toStrictEqual({
      event: "pdf_label_renamed",
      data: {
        label_target: "accountNumber",
        invoice_language: "en",
        device: "phone",
        from_suggestion: true,
        suggestion: "IBAN",
        label_length: 4,
        was_renamed_before: false,
      },
    });
  });

  it("keeps typed wording out, sending only its length", () => {
    const change = getPdfLabelChangeEvent({
      ...BASE,
      labelAtOpen: "IBAN",
      labelAtClose: "Konto bankowe Jana",
    });

    expect(change?.data).toMatchObject({
      from_suggestion: false,
      suggestion: undefined,
      label_length: 18,
      was_renamed_before: true,
    });
    expect(JSON.stringify(change)).not.toContain("Jana");
  });

  it("reports an emptied label as a reset", () => {
    expect(
      getPdfLabelChangeEvent({
        ...BASE,
        labelAtOpen: "IBAN",
        labelAtClose: "  ",
      }),
    ).toStrictEqual({
      event: "pdf_label_reset_to_default",
      data: {
        label_target: "accountNumber",
        invoice_language: "en",
        device: "phone",
      },
    });
  });
});
