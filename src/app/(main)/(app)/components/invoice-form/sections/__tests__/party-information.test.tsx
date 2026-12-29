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

function queryButton(name: string) {
  return screen.queryByRole("button", { name });
}

function getDetails(name: "Seller details" | "Buyer details") {
  return within(screen.getByRole("group", { name }));
}

describe("collapsing the seller and buyer details", () => {
  it("starts open and folds to a card with the main details", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(queryButton("Edit seller details")).not.toBeInTheDocument();

    await user.click(getButton("Collapse seller details"));

    const card = getDetails("Seller details");

    expect(card.queryByRole("textbox")).not.toBeInTheDocument();
    expect(card.getByText("Northwind Studio")).toBeInTheDocument();
    expect(card.getByText(/12 Mill Lane/)).toBeInTheDocument();
    // under the invoice's own label for the tax number
    expect(card.getByText("Tax ID GB123456789")).toBeInTheDocument();
    expect(card.getByText("hello@northwind.studio")).toBeInTheDocument();
    expect(card.queryByText(/GB29NWBK/)).not.toBeInTheDocument();
    expect(card.queryByText("Weekdays only")).not.toBeInTheDocument();
    // the buyer is folded on its own
    expect(getButton("Collapse buyer details")).toBeInTheDocument();
  });

  it("moves focus between Collapse and Edit, from the keyboard too", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    getButton("Collapse buyer details").focus();
    await user.keyboard("{Enter}");
    expect(getButton("Edit buyer details")).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(getButton("Collapse buyer details")).toHaveFocus();
  });

  it("opens the fields from the card's summary, with what was typed kept", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const name = getDetails("Buyer details").getByRole("textbox", {
      name: /^Name/,
    });
    await user.clear(name);
    await user.type(name, "Fjord Analytics");
    await user.click(getButton("Collapse buyer details"));
    await user.click(screen.getByText("Fjord Analytics"));

    expect(
      getDetails("Buyer details").getByRole("textbox", { name: /^Name/ }),
    ).toHaveValue("Fjord Analytics");
  });

  it("remembers the choice for the seller and the buyer separately", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Harness />);

    await user.click(getButton("Collapse seller details"));
    unmount();
    render(<Harness />);

    expect(getButton("Edit seller details")).toBeInTheDocument();
    expect(getButton("Collapse buyer details")).toBeInTheDocument();
    expect(
      localStorage.getItem(SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY),
    ).toBe("true");
    expect(
      localStorage.getItem(BUYER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY),
    ).toBeNull();

    await user.click(getButton("Edit seller details"));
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
    await user.click(getButton("Collapse buyer details"));

    const card = getDetails("Buyer details");

    expect(card.getByText("No name yet")).toBeInTheDocument();
    expect(card.getByText("Buyer name is required")).toBeInTheDocument();
    expect(card.getByText("Buyer address is required")).toBeInTheDocument();
  });

  it("marks details left out of the PDF and skips empty ones", async () => {
    const user = userEvent.setup();
    render(<Harness seller={{ vatNoFieldIsVisible: false, email: "" }} />);

    await user.click(getButton("Collapse seller details"));

    const card = getDetails("Seller details");

    expect(card.getByText("Tax ID GB123456789")).toBeInTheDocument();
    expect(card.getAllByText("Hidden on invoice")).toHaveLength(1);
    expect(card.queryByText(/@/)).not.toBeInTheDocument();
  });

  it("keeps the saved contact's own card, without a Collapse button", async () => {
    const { seller } = getInitialInvoiceData();
    localStorage.setItem(
      SELLERS_LOCAL_STORAGE_KEY,
      JSON.stringify([{ ...seller, ...SELLER, id: "1" }]),
    );
    localStorage.setItem(SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY, "true");

    const user = userEvent.setup();
    render(<Harness />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Select Seller" }),
      "Northwind Studio",
    );

    expect(await screen.findByTestId("seller-saved-card")).toBeInTheDocument();
    expect(queryButton("Collapse seller details")).not.toBeInTheDocument();
    expect(queryButton("Edit seller details")).not.toBeInTheDocument();
  });
});
