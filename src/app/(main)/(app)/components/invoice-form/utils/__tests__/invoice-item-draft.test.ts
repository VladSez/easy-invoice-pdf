import { describe, expect, it } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import type { InvoiceData } from "@/app/schema";

import { copyInvoiceData, getItemDraftIssues } from "../invoice-item-draft";

function getInvoice(customColumnLabel: string): InvoiceData {
  return { ...getInitialInvoiceData(), customColumnLabel };
}

function getIssuePaths({ before, after }: { before: string; after: string }) {
  return getItemDraftIssues({
    initialDraft: getInvoice(before),
    draft: getInvoice(after),
    index: 0,
  }).map((issue) => {
    return issue.path.join(".");
  });
}

describe("getItemDraftIssues", () => {
  it("lets a column name that was already too long stay as it was", () => {
    expect(
      getIssuePaths({ before: "a".repeat(31), after: "a".repeat(31) }),
    ).toEqual([]);
  });

  it("blocks a too long column name changed to another too long one", () => {
    expect(
      getIssuePaths({ before: "a".repeat(31), after: "a".repeat(32) }),
    ).toEqual(["customColumnLabel"]);
  });

  it("blocks a valid column name made too long", () => {
    expect(getIssuePaths({ before: "Code", after: "a".repeat(31) })).toEqual([
      "customColumnLabel",
    ]);
  });

  it("lets a too long name stay when the column before it was removed", () => {
    const tooLong = { label: "a".repeat(31), isVisible: true };
    const initialDraft = {
      ...getInitialInvoiceData(),
      extraCustomColumns: [{ label: "SKU", isVisible: true }, tooLong],
    };
    const getIssueCount = (label: string) => {
      return getItemDraftIssues({
        initialDraft,
        draft: { ...initialDraft, extraCustomColumns: [{ ...tooLong, label }] },
        index: 0,
      }).length;
    };

    expect(getIssueCount(tooLong.label)).toBe(0);
    expect(getIssueCount("b".repeat(31))).toBe(1);
  });
});

describe("copyInvoiceData", () => {
  it("copies every level, so changing the copy leaves the original alone", () => {
    const original = getInvoice("Code");
    const copy = copyInvoiceData(original);

    expect(copy).toEqual(original);

    copy.items[0].name = "Changed";

    expect(original.items[0].name).not.toBe("Changed");
  });
});
