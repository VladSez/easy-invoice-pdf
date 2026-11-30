// @vitest-environment happy-dom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";

import type { InvoicePdfInstance } from "../invoice-pdf-instance-context";

// Stands in for a chunk that can't be downloaded (a dropped connection mid-load)
vi.mock("../invoice-pdf-generator", () => {
  throw new Error("Failed to load chunk invoice-pdf-generator.js");
});

import { loadInvoicePdfGenerator } from "../lazy-invoice-pdf-generator";

describe("loadInvoicePdfGenerator", () => {
  afterEach(() => {
    cleanup();
  });

  it("resolves, rather than rejects, when the PDF engine can't be downloaded", async () => {
    await expect(loadInvoicePdfGenerator()).resolves.toBeTypeOf("function");
  });

  it("reports the failed download as the PDF's error, so the form stays up", async () => {
    const Generator = await loadInvoicePdfGenerator();

    const onInstanceChange = vi.fn();

    const { container } = render(
      <Generator
        invoiceData={getInitialInvoiceData()}
        qrCodeDataUrl=""
        onInstanceChange={onInstanceChange}
      />,
    );

    // renders nothing: the form and the preview's own error state stay in charge
    expect(container.innerHTML).toBe("");

    expect(onInstanceChange).toHaveBeenCalledTimes(1);

    const [[instance]] = onInstanceChange.mock.calls as [[InvoicePdfInstance]];

    expect(instance).toMatchObject({ loading: false, url: null, blob: null });

    expect(instance.error).toContain("The PDF engine failed to load");
  });
});
