// @vitest-environment happy-dom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import { BUYERS_LOCAL_STORAGE_KEY } from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => {
  return {
    toast: {
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
      dismiss: vi.fn(),
    },
  };
});

vi.mock("@sentry/nextjs", () => {
  return { captureException: vi.fn() };
});

vi.mock("@/lib/analytics/track-event", () => {
  return { trackEvent: vi.fn() };
});

vi.mock("@/hooks/use-media-query", () => {
  return {
    useIsDesktop: () => {
      return true;
    },
    useIsPhoneWidth: () => {
      return false;
    },
    useIsPhoneWidthOnClient: () => {
      return false;
    },
  };
});

import { InvoiceForm } from "../index";
import type { ItemDialogState } from "../sections/invoice-items";

// renders the whole form twice, which is slow while other suites run beside it
vi.setConfig({ testTimeout: 30_000 });

const DEBOUNCE_WAIT = 1000;

function getBuyerSelect() {
  return screen.getByRole("combobox", { name: "Select Buyer", hidden: true });
}

function getSellerName() {
  return document.querySelector<HTMLTextAreaElement>("#sellerName")!;
}

describe("InvoiceForm rebuilt for another layout under an open item dialog", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
  });

  it("keeps a delete the parent never got, so saving can't duplicate an item", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const handleInvoiceDataChange = vi.fn();
    const openItemDialogRef: { current: ItemDialogState | null } = {
      current: null,
    };
    const initialInvoiceData = getInitialInvoiceData();
    const invoiceData = {
      ...initialInvoiceData,
      items: ["Alpha", "Bravo", "Charlie"].map((name) => {
        return { ...initialInvoiceData.items[0], name };
      }),
    };
    const getForm = (layout: string) => {
      return (
        <TooltipProvider key={layout} delayDuration={0}>
          <InvoiceForm
            invoiceData={invoiceData}
            handleInvoiceDataChange={handleInvoiceDataChange}
            openItemDialogRef={openItemDialogRef}
          />
        </TooltipProvider>
      );
    };
    const { rerender } = render(getForm("phone"));

    // an invalid field anywhere keeps every later edit from the parent
    const validName = getSellerName().value;

    fireEvent.change(getSellerName(), { target: { value: "" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Invoice Item 1" }),
    );
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: /^Delete/,
      }),
    );
    await vi.advanceTimersByTimeAsync(DEBOUNCE_WAIT);
    expect(handleInvoiceDataChange).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Invoice Item 2" }),
    );
    rerender(getForm("desktop"));

    const dialog = screen.getByRole("dialog", { name: "Edit item 2" });

    fireEvent.change(within(dialog).getByRole("textbox", { name: "Name" }), {
      target: { value: "Charlie edited" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_WAIT);

    fireEvent.change(getSellerName(), { target: { value: validName } });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_WAIT);

    const [savedInvoice] = handleInvoiceDataChange.mock.lastCall ?? [];

    expect(
      savedInvoice.items.map((item: { name: string }) => {
        return item.name;
      }),
    ).toEqual(["Bravo", "Charlie edited"]);
  });

  it("keeps the saved buyer picked before the switch selected", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const openItemDialogRef: { current: ItemDialogState | null } = {
      current: null,
    };
    const initialInvoiceData = getInitialInvoiceData();
    const [buyerA, buyerB] = ["buyer-a", "buyer-b"].map((id) => {
      return { ...initialInvoiceData.buyer, id, name: id };
    });
    const [item] = initialInvoiceData.items;
    const invoiceData = {
      ...initialInvoiceData,
      buyer: buyerA,
      items: [item, item],
    };

    localStorage.setItem(
      BUYERS_LOCAL_STORAGE_KEY,
      JSON.stringify([buyerA, buyerB]),
    );

    const getForm = (layout: string) => {
      return (
        <TooltipProvider key={layout} delayDuration={0}>
          <InvoiceForm
            invoiceData={invoiceData}
            handleInvoiceDataChange={vi.fn()}
            openItemDialogRef={openItemDialogRef}
          />
        </TooltipProvider>
      );
    };
    const { rerender } = render(getForm("phone"));

    expect(getBuyerSelect()).toHaveValue("buyer-a");

    // an invalid field keeps the parent on the first buyer
    fireEvent.change(getSellerName(), { target: { value: "" } });
    fireEvent.change(getBuyerSelect(), { target: { value: "buyer-b" } });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_WAIT);
    fireEvent.click(
      screen.getByRole("button", { name: "Edit Invoice Item 1" }),
    );
    rerender(getForm("desktop"));

    expect(getBuyerSelect()).toHaveValue("buyer-b");
  });
});
