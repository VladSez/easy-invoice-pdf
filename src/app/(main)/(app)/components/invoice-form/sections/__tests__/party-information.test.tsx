// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import {
  BUYER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY,
  type BuyerData,
  BUYERS_LOCAL_STORAGE_KEY,
  type InvoiceData,
  invoiceSchema,
  SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY,
  type SellerData,
  SELLERS_LOCAL_STORAGE_KEY,
} from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";
import { zodResolverForOutput } from "@/lib/zod-resolver-for-output";
import "@testing-library/jest-dom/vitest";

vi.mock("@/lib/analytics/track-event", () => {
  return {
    trackEvent: vi.fn(),
  };
});

import { Accordion, AccordionItem } from "@/components/ui/accordion";

import { BuyerInformation } from "../buyer-information";
import { SellerInformation } from "../seller-information";

const SELLER = {
  name: "Northwind Studio",
  address: "12 Mill Lane\nLeeds",
  vatNo: "GB123456789",
  vatNoLabelText: "Tax ID",
  vatNoFieldIsVisible: true,
  email: "hello@northwind.studio",
  emailFieldIsVisible: true,
  accountNumber: "GB29NWBK60161331926819",
  notes: "Weekdays only",
} as const satisfies Partial<SellerData>;

const BUYER = {
  name: "Acme GmbH",
  address: "Hauptstrasse 5",
} as const satisfies Partial<BuyerData>;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

interface HarnessProps {
  seller?: Partial<SellerData>;
  buyer?: Partial<BuyerData>;
}

/** Both sections in a form that validates on change, the way the invoice form does. */
function Harness({ seller, buyer }: HarnessProps) {
  const invoiceData = useMemo(() => {
    const initial = getInitialInvoiceData();

    return {
      ...initial,
      seller: { ...initial.seller, ...SELLER, ...seller },
      buyer: { ...initial.buyer, ...BUYER, ...buyer },
    };
  }, [seller, buyer]);

  const { control, setValue, formState } = useForm<InvoiceData>({
    defaultValues: invoiceData,
    resolver: zodResolverForOutput(invoiceSchema),
    mode: "onChange",
  });

  // the invoice form reads the errors, which is what makes the form collect them
  void formState.errors;

  const shared = { control, setValue, invoiceData, isMobile: false };

  return (
    <TooltipProvider>
      <Accordion type="multiple" value={["seller", "buyer"]}>
        <AccordionItem value="seller">
          <SellerInformation {...shared} />
        </AccordionItem>
        <AccordionItem value="buyer">
          <BuyerInformation {...shared} />
        </AccordionItem>
      </Accordion>
    </TooltipProvider>
  );
}

function getButton(name: string) {
  return screen.getByRole("button", { name });
}

/** The Collapse buttons above the first field and after the last one. */
function getCollapseButtons(party: "seller" | "buyer") {
  const [top, end, ...others] = screen.getAllByRole("button", {
    name: `Collapse ${party} details`,
  });

  if (!top || !end || others.length > 0) {
    throw new Error(`Expected two Collapse buttons for the ${party}`);
  }

  return { top, end };
}

function queryButton(name: string) {
  return screen.queryByRole("button", { name });
}

function getDetails(name: "Seller details" | "Buyer details") {
  return within(screen.getByRole("group", { name }));
}

describe("collapsing the seller and buyer details", () => {
  it("starts open and folds to a card with every filled-in detail", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(queryButton("Expand seller details")).not.toBeInTheDocument();

    await user.click(getCollapseButtons("seller").top);

    const card = getDetails("Seller details");

    expect(card.queryByRole("textbox")).not.toBeInTheDocument();
    expect(card.getByText("Northwind Studio")).toBeInTheDocument();
    expect(card.getByText(/12 Mill Lane/)).toBeInTheDocument();
    // under the invoice's own label for the tax number
    expect(card.getByText("Tax ID")).toBeInTheDocument();
    expect(card.getByText("GB123456789")).toBeInTheDocument();
    expect(card.getByText("hello@northwind.studio")).toBeInTheDocument();
    expect(card.getByText("GB29NWBK60161331926819")).toBeInTheDocument();
    expect(card.getByText("Weekdays only")).toBeInTheDocument();
    // it is only on this invoice, so there is nothing saved to edit or delete
    expect(card.queryByText("Saved")).not.toBeInTheDocument();
    expect(card.getAllByRole("button")).toHaveLength(1);
    // the buyer is folded on its own
    expect(getCollapseButtons("buyer").top).toBeInTheDocument();
  });

  it("moves focus between Collapse and Expand, from the keyboard too", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    getCollapseButtons("buyer").top.focus();
    await user.keyboard("{Enter}");
    expect(getButton("Expand buyer details")).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(getCollapseButtons("buyer").top).toHaveFocus();
  });

  it("collapses from the end of the fields too, and shows the card", async () => {
    const scrollIntoView = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockImplementation(() => {
        return undefined;
      });
    const user = userEvent.setup();
    render(<Harness />);

    const notes = getDetails("Seller details").getByRole("textbox", {
      name: /^Notes/,
    });
    const { end } = getCollapseButtons("seller");

    expect(
      notes.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(end);

    expect(getButton("Expand seller details")).toHaveFocus();
    expect(scrollIntoView.mock.contexts).toContain(
      screen.getByTestId("seller-details-card"),
    );
    scrollIntoView.mockRestore();
  });

  it("keeps what was typed when collapsed and expanded", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const name = getDetails("Buyer details").getByRole("textbox", {
      name: /^Name/,
    });
    await user.clear(name);
    await user.type(name, "Fjord Analytics");
    await user.click(getCollapseButtons("buyer").top);
    expect(
      getDetails("Buyer details").getByText("Fjord Analytics"),
    ).toBeInTheDocument();
    await user.click(getButton("Expand buyer details"));

    expect(
      getDetails("Buyer details").getByRole("textbox", { name: /^Name/ }),
    ).toHaveValue("Fjord Analytics");
  });

  it("remembers the choice for the seller and the buyer separately", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Harness />);

    await user.click(getCollapseButtons("seller").top);
    unmount();
    render(<Harness />);

    expect(getButton("Expand seller details")).toBeInTheDocument();
    expect(getCollapseButtons("buyer").top).toBeInTheDocument();
    expect(
      localStorage.getItem(SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY),
    ).toBe("true");
    expect(
      localStorage.getItem(BUYER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY),
    ).toBeNull();

    await user.click(getButton("Expand seller details"));
    expect(
      localStorage.getItem(SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY),
    ).toBe("false");
  });

  it("lists validation errors on the card", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const buyer = getDetails("Buyer details");
    await user.clear(buyer.getByRole("textbox", { name: /^Name/ }));
    await user.clear(buyer.getByRole("textbox", { name: /^Address/ }));
    await user.click(getCollapseButtons("buyer").top);

    const card = getDetails("Buyer details");

    expect(card.getByText("No name yet")).toBeInTheDocument();
    expect(card.getByText("Buyer name is required")).toBeInTheDocument();
    expect(card.getByText("Buyer address is required")).toBeInTheDocument();
  });

  it("marks details left out of the PDF and skips empty ones", async () => {
    const user = userEvent.setup();
    render(<Harness seller={{ vatNoFieldIsVisible: false, email: "" }} />);

    await user.click(getCollapseButtons("seller").top);

    const card = getDetails("Seller details");

    expect(card.getByText("GB123456789")).toBeInTheDocument();
    expect(card.getAllByText("Hidden in PDF")).toHaveLength(1);
    expect(card.queryByText(/@/)).not.toBeInTheDocument();
  });
});

describe("the saved seller and buyer cards", () => {
  /** Saves the seller and the buyer in the browser, then picks one on the invoice. */
  async function pickSaved({ label, name }: PickSavedArgs) {
    const { seller, buyer } = getInitialInvoiceData();
    localStorage.setItem(
      SELLERS_LOCAL_STORAGE_KEY,
      JSON.stringify([{ ...seller, ...SELLER, id: "1" }]),
    );
    localStorage.setItem(
      BUYERS_LOCAL_STORAGE_KEY,
      JSON.stringify([{ ...buyer, ...BUYER, id: "2" }]),
    );

    const user = userEvent.setup();
    render(<Harness />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: `Select ${label}` }),
      name,
    );

    return user;
  }

  const PARTIES = [
    { label: "Seller", party: "seller", name: SELLER.name },
    { label: "Buyer", party: "buyer", name: BUYER.name },
  ] as const;

  it.each(PARTIES)(
    "shows a saved $party as a card with Edit and Delete, never collapsed",
    async ({ label, party, name }) => {
      localStorage.setItem(SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY, "true");
      localStorage.setItem(BUYER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY, "true");
      await pickSaved({ label, name });

      const card = within(await screen.findByTestId(`${party}-saved-card`));

      expect(card.getByText(name)).toBeInTheDocument();
      expect(card.getByText("Saved")).toBeInTheDocument();
      expect(
        card.getByRole("button", { name: `Edit ${party}` }),
      ).toBeInTheDocument();
      expect(
        card.getByRole("button", { name: `Delete ${party}` }),
      ).toBeInTheDocument();
      expect(queryButton(`Collapse ${party} details`)).not.toBeInTheDocument();
      expect(queryButton(`Expand ${party} details`)).not.toBeInTheDocument();
    },
  );

  it.each(PARTIES)(
    "opens the $party's dialog from Edit, filled in",
    async ({ label, party, name }) => {
      const user = await pickSaved({ label, name });

      await user.click(getButton(`Edit ${party}`));

      const dialog = within(await screen.findByRole("dialog"));

      expect(
        dialog.getByRole("heading", { name: `Edit ${party}` }),
      ).toBeInTheDocument();
      expect(dialog.getByRole("textbox", { name: /^Name/ })).toHaveValue(name);

      await user.click(dialog.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it.each(PARTIES)(
    "deletes the saved $party only once confirmed",
    async ({ label, party, name }) => {
      const user = await pickSaved({ label, name });

      await user.click(getButton(`Delete ${party}`));
      await user.click(getButton("Cancel"));
      expect(screen.getByTestId(`${party}-saved-card`)).toBeInTheDocument();

      await user.click(getButton(`Delete ${party}`));
      await user.click(getButton("Delete"));
      expect(
        screen.queryByTestId(`${party}-saved-card`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("combobox", { name: `Select ${label}` }),
      ).not.toBeInTheDocument();
    },
  );
});

interface PickSavedArgs {
  /** As the dropdown names it: "Select Seller". */
  label: "Seller" | "Buyer";
  /** The saved name to pick. */
  name: string;
}
