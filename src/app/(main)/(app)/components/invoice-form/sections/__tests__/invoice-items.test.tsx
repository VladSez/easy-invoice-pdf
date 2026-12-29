// @vitest-environment happy-dom

import {
  cleanup,
  render,
  screen,
  within,
  fireEvent,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useMemo } from "react";
import {
  type Control,
  type FieldErrors,
  type UseFieldArrayAppend,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import type * as InvoiceSchema from "@/app/schema";
import {
  type InvoiceData,
  type InvoiceItemData,
  type SupportedNumberFormatLocale,
  invoiceSchema,
} from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";
import { zodResolverForOutput } from "@/lib/zod-resolver-for-output";
import { MOCK_INVOICE_ITEM_DATA } from "@/utils/__tests__/data";
import "@testing-library/jest-dom/vitest";

const { MOCK_MAX_INVOICE_ITEMS, screenSize } = vi.hoisted(() => {
  return {
    MOCK_MAX_INVOICE_ITEMS: 5,
    /** Set `isPhone` for a test that needs the phone layout. */
    screenSize: { isPhone: false },
  };
});

vi.mock("@/app/schema", async (importOriginal) => {
  const actual = await importOriginal<typeof InvoiceSchema>();

  return {
    ...actual,
    MAX_INVOICE_ITEMS: MOCK_MAX_INVOICE_ITEMS,
  };
});

vi.mock("@/lib/analytics/track-event", () => {
  return {
    trackEvent: vi.fn(),
  };
});

vi.mock("@/hooks/use-media-query", () => {
  return {
    useIsDesktop: () => {
      return true;
    },
    useIsPhoneWidth: () => {
      return screenSize.isPhone;
    },
    useIsPhoneWidthOnClient: () => {
      return screenSize.isPhone;
    },
  };
});

import { trackEvent } from "@/lib/analytics/track-event";

import { InvoiceItems, type ItemDialogState } from "../invoice-items";

// a collapsed single item is remembered, so it would carry over into the next test
afterEach(() => {
  localStorage.clear();
});

interface InvoiceItemsTestHarnessProps {
  itemCount: number;
  append?: UseFieldArrayAppend<InvoiceData, "items">;
  onRemove?: (index: number) => void;
  /** Overrides the name of the item at each given index. */
  itemNames?: Record<number, string>;
  /** The invoice's resolved number format, `en` unless a test picks another one. */
  numberFormatLocale?: SupportedNumberFormatLocale;
  /** The invoice's template, `default` unless a test picks another one. */
  template?: InvoiceData["template"];
  /** Overrides applied to every item, e.g. to start with a discount. */
  itemOverrides?: Partial<InvoiceItemData>;
  /** Overrides applied to the invoice itself, e.g. to start with custom columns. */
  formOverrides?: Partial<InvoiceData>;
  /** Validation errors to show, as the form would pass them down. */
  errors?: FieldErrors<InvoiceData>;
  /**
   * Validates against `invoiceSchema` on change and passes the resulting errors down, the
   * way the real form does. Takes precedence over `errors`.
   */
  validate?: boolean;
  /** The invoice's language, `en` unless a test picks another one. */
  language?: InvoiceData["language"];
  /** Filled in with a getter for the invoice form's values. */
  onFormReady?: (getValues: () => InvoiceData) => void;
  /** Keeps an open item dialog for a form mounted in this one's place. */
  openItemDialogRef?: { current: ItemDialogState | null };
}

function InvoiceItemsTestHarness({
  itemCount,
  append,
  onRemove = vi.fn(),
  itemNames,
  numberFormatLocale = "en",
  template = "default",
  itemOverrides,
  formOverrides,
  errors = {},
  validate = false,
  language = "en",
  onFormReady,
  openItemDialogRef,
}: InvoiceItemsTestHarnessProps) {
  const invoiceData = useMemo(() => {
    return {
      ...getInitialInvoiceData(),
      template,
      language,
      ...formOverrides,
      items: Array.from({ length: itemCount }, (_, index) => {
        return {
          ...MOCK_INVOICE_ITEM_DATA,
          ...itemOverrides,
          name: itemNames?.[index] ?? MOCK_INVOICE_ITEM_DATA.name,
        };
      }),
    };
  }, [itemCount, itemNames, itemOverrides, formOverrides, template, language]);

  const {
    control,
    getValues,
    setValue,
    clearErrors,
    formState: { errors: formErrors },
  } = useForm<InvoiceData>({
    defaultValues: invoiceData,
    resolver: validate ? zodResolverForOutput(invoiceSchema) : undefined,
    mode: "onChange",
  });

  useEffect(() => {
    onFormReady?.(getValues);
  }, [getValues, onFormReady]);

  // the way the invoice form passes it down
  const taxLabelText = useWatch({ control, name: "taxLabelText" }) || "VAT";

  // A real field array, so confirming a delete actually drops the item and re-indexes the
  // ones after it, the way `useFieldArray` does in the form.
  const {
    fields,
    append: appendField,
    insert,
    remove,
  } = useFieldArray({ control, name: "items" });

  return (
    <TooltipProvider delayDuration={0}>
      <InvoiceItems
        control={control as Control<InvoiceData>}
        fields={fields}
        handleRemoveInvoiceItem={(index) => {
          onRemove(index);
          remove(index);
        }}
        append={append ?? appendField}
        insert={insert}
        errors={validate ? formErrors : errors}
        currency="EUR"
        template={template}
        taxLabelText={taxLabelText}
        numberFormatLocale={numberFormatLocale}
        language={language}
        getValues={getValues}
        setValue={setValue}
        clearErrors={clearErrors}
        openItemDialogRef={openItemDialogRef}
      />
    </TooltipProvider>
  );
}

function renderInvoiceItems(props: InvoiceItemsTestHarnessProps) {
  return render(<InvoiceItemsTestHarness {...props} />);
}

function getAddInvoiceItemButton() {
  return screen.getByRole("button", { name: "Add invoice item" });
}

function getDeleteItemButton(itemNumber: number) {
  return screen.getByRole("button", {
    name: `Delete Invoice Item ${itemNumber}`,
  });
}

function getDialog() {
  return screen.getByRole("alertdialog");
}

/** The items, whether shown as cards or, for a single one, as its fields. */
function getItems() {
  return screen.getAllByRole("group", { name: /^Item \d+$/ });
}

function getItem(itemNumber: number) {
  return screen.getByRole("group", { name: `Item ${itemNumber}` });
}

function getCollapseButton() {
  return screen.getByRole("button", { name: "Collapse Invoice Item 1" });
}

type User = ReturnType<typeof userEvent.setup>;

interface OpenItemDialogArgs {
  user: User;
  /** The item's number as its card shows it, from 1. */
  itemNumber: number;
}

/** Opens an item's dialog from its card and returns it. */
async function openItemDialog({ user, itemNumber }: OpenItemDialogArgs) {
  await user.click(
    screen.getByRole("button", { name: `Edit Invoice Item ${itemNumber}` }),
  );

  return await screen.findByRole("dialog", {
    name: `Edit item ${itemNumber}`,
  });
}

/** Opens the dialog for a new item and returns it. */
async function openNewItemDialog(user: User) {
  await user.click(getAddInvoiceItemButton());

  return await screen.findByRole("dialog", { name: "New item" });
}

async function saveItemDialog(user: User) {
  await user.click(screen.getByRole("button", { name: /^(Save|Add item)$/ }));
  await vi.waitFor(() => {
    expect(
      screen.queryByRole("dialog", { name: /^(Edit item \d+|New item)$/ }),
    ).not.toBeInTheDocument();
  });
}

describe("InvoiceItems max invoice items", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("enables the add button when below the item limit", () => {
    renderInvoiceItems({ itemCount: MOCK_MAX_INVOICE_ITEMS - 1 });

    expect(getAddInvoiceItemButton()).toBeEnabled();
  });

  it("disables the add button when the item limit is reached", () => {
    renderInvoiceItems({ itemCount: MOCK_MAX_INVOICE_ITEMS });

    expect(getAddInvoiceItemButton()).toBeDisabled();
  });

  it("appends a new item, with defaults for what isn't filled in, on save", async () => {
    const user = userEvent.setup();
    const append = vi.fn();

    renderInvoiceItems({
      itemCount: MOCK_MAX_INVOICE_ITEMS - 1,
      append,
    });

    const dialog = await openNewItemDialog(user);

    // nothing is added before the item is saved
    expect(append).not.toHaveBeenCalled();
    expect(trackEvent).not.toHaveBeenCalled();

    await user.type(
      within(dialog).getByRole("textbox", { name: "Name" }),
      "Design review",
    );
    const price = within(dialog).getByRole("spinbutton", {
      name: "Unit price",
    });
    await user.clear(price);
    await user.type(price, "95");
    await saveItemDialog(user);

    expect(append).toHaveBeenCalledTimes(1);
    expect(append.mock.calls[0][0]).toEqual({
      invoiceItemNumberIsVisible: true,
      name: "Design review",
      nameFieldIsVisible: true,
      amount: 1,
      amountFieldIsVisible: true,
      unit: "",
      unitFieldIsVisible: true,
      netPrice: "95",
      netPriceFieldIsVisible: true,
      vat: "NP",
      vatFieldIsVisible: true,
      netAmount: 95,
      netAmountFieldIsVisible: true,
      vatAmount: 0,
      vatAmountFieldIsVisible: true,
      preTaxAmount: 95,
      preTaxAmountFieldIsVisible: true,
      discountType: "percentage",
      discountValue: 0,
      discountLabel: "",
      discountAmount: 0,
      typeOfGTU: "",
      typeOfGTUFieldIsVisible: true,
      extraCustomColumnValues: [],
    });
    expect(trackEvent).toHaveBeenCalledWith({ event: "add_invoice_item" });
  });

  it("does not append when the item limit is reached", async () => {
    const user = userEvent.setup();
    const append = vi.fn();

    renderInvoiceItems({
      itemCount: MOCK_MAX_INVOICE_ITEMS,
      append,
    });

    await user.click(getAddInvoiceItemButton());

    expect(append).not.toHaveBeenCalled();
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("reports each flip of the number column and tax summary switches", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("switch", { name: /^Number column/ }));
    await user.click(
      screen.getByRole("switch", { name: /^VAT summary table/ }),
    );

    expect(vi.mocked(trackEvent).mock.calls).toEqual([
      [
        {
          event: "item_number_column_toggle",
          data: { is_visible: false },
        },
      ],
      [
        {
          event: "vat_summary_table_toggle",
          data: { is_visible: false },
        },
      ],
    ]);
  });

  it("shows the max items tooltip when the limit is reached", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: MOCK_MAX_INVOICE_ITEMS });

    await user.hover(getAddInvoiceItemButton());

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      `Invoices support at most ${MOCK_MAX_INVOICE_ITEMS} line items`,
    );
  });

  it("shows the default add-item tooltip when below the limit", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.hover(getAddInvoiceItemButton());

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Add a new line item with name, quantity, price and tax details",
    );
  });

  it("renders one card per invoice item", () => {
    renderInvoiceItems({ itemCount: 2 });

    expect(getItems()).toHaveLength(2);
    expect(getItem(1)).toBeInTheDocument();
    expect(getItem(2)).toBeInTheDocument();
  });
});

describe("InvoiceItems delete confirmation dialog", () => {
  // The dialog's own copy, truncation and focus behaviour is covered directly in
  // `sections/components/__tests__/delete-invoice-item-dialog.test.tsx`. What is left here is
  // the wiring: that the trash buttons open it for the right item, name it from the *form*
  // rather than from a debounced copy of the data, and hand the right index back on confirm.
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("does not render the dialog until an item's delete button is pressed", () => {
    renderInvoiceItems({ itemCount: 2 });

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("offers no delete button while the invoice has a single item", () => {
    renderInvoiceItems({ itemCount: 1 });

    expect(
      screen.queryByRole("button", { name: "Delete Invoice Item 1" }),
    ).not.toBeInTheDocument();
  });

  it("lets the first item be deleted once there is another one", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({ itemCount: 2, onRemove });

    await user.click(getDeleteItemButton(1));
    await user.click(screen.getByRole("button", { name: "Delete Item 1" }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("names the item the user is deleting, reading the name from the form", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2, itemNames: { 1: "Consulting" } });

    // Rename the item, then delete it straight away: the dialog has to pick up the edit that
    // is still sitting in the form rather than the name the invoice data was created with.
    await openItemDialog({ user, itemNumber: 2 });
    const itemNameInput = screen.getByRole("textbox", { name: "Name" });
    await user.clear(itemNameInput);
    await user.type(itemNameInput, "Renamed just now");
    await saveItemDialog(user);

    await user.click(getDeleteItemButton(2));

    expect(getDialog()).toHaveTextContent('"Renamed just now"');
  });

  it("passes the pressed item's index to the remove handler", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({ itemCount: 3, onRemove });

    await user.click(getDeleteItemButton(3));
    await user.click(screen.getByRole("button", { name: "Delete Item 3" }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("does not remove anything when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({ itemCount: 2, onRemove });

    await user.click(getDeleteItemButton(2));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onRemove).not.toHaveBeenCalled();
  });
});

describe("InvoiceItems with several invoice items", () => {
  /** Distinct names, so a test can tell which item the UI actually acted on. */
  const ITEM_NAMES = {
    0: "Design work",
    1: "Backend work",
    2: "QA work",
    3: "Docs work",
  };

  const ITEM_COUNT = 4;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("gives every item its own delete button", () => {
    renderInvoiceItems({ itemCount: ITEM_COUNT, itemNames: ITEM_NAMES });

    expect(getItems()).toHaveLength(ITEM_COUNT);

    for (const itemNumber of [1, 2, 3, 4]) {
      expect(getDeleteItemButton(itemNumber)).toBeInTheDocument();
    }
  });

  it.each([
    [2, "Backend work"],
    [3, "QA work"],
    [4, "Docs work"],
  ])(
    "opens the dialog for item %i and names it %s",
    async (itemNumber, expectedName) => {
      const user = userEvent.setup();

      renderInvoiceItems({ itemCount: ITEM_COUNT, itemNames: ITEM_NAMES });

      await user.click(getDeleteItemButton(itemNumber));

      const dialog = getDialog();

      expect(
        within(dialog).getByRole("heading", {
          name: `Delete Item ${itemNumber}?`,
        }),
      ).toBeInTheDocument();
      expect(dialog).toHaveTextContent(`"${expectedName}"`);
    },
  );

  it("removes a middle item and renumbers the ones after it", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({
      itemCount: ITEM_COUNT,
      itemNames: ITEM_NAMES,
      onRemove,
    });

    await user.click(getDeleteItemButton(2));
    await user.click(screen.getByRole("button", { name: "Delete Item 2" }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(1);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    // Three items remain, numbered without a gap
    expect(getItems()).toHaveLength(3);
    expect(
      screen.queryByRole("button", { name: "Delete Invoice Item 4" }),
    ).not.toBeInTheDocument();

    // ...and what used to be item 3 has slid into position 2, name and all
    await user.click(getDeleteItemButton(2));

    expect(getDialog()).toHaveTextContent('"QA work"');
  });

  it("removes the last item without disturbing the ones before it", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({
      itemCount: ITEM_COUNT,
      itemNames: ITEM_NAMES,
      onRemove,
    });

    await user.click(getDeleteItemButton(ITEM_COUNT));
    await user.click(
      screen.getByRole("button", { name: `Delete Item ${ITEM_COUNT}` }),
    );

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(ITEM_COUNT - 1);
    expect(getItems()).toHaveLength(3);

    await user.click(getDeleteItemButton(3));

    expect(getDialog()).toHaveTextContent('"QA work"');
  });

  it("keeps every item when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({
      itemCount: ITEM_COUNT,
      itemNames: ITEM_NAMES,
      onRemove,
    });

    await user.click(getDeleteItemButton(3));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onRemove).not.toHaveBeenCalled();
    expect(getItems()).toHaveLength(ITEM_COUNT);
  });

  it("deletes repeatedly, targeting the right item each time", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    renderInvoiceItems({
      itemCount: ITEM_COUNT,
      itemNames: ITEM_NAMES,
      onRemove,
    });

    // Delete "Backend work" (item 2), then "QA work" which takes its place
    await user.click(getDeleteItemButton(2));
    await user.click(screen.getByRole("button", { name: "Delete Item 2" }));

    await user.click(getDeleteItemButton(2));
    expect(getDialog()).toHaveTextContent('"QA work"');
    await user.click(screen.getByRole("button", { name: "Delete Item 2" }));

    expect(onRemove).toHaveBeenNthCalledWith(1, 1);
    expect(onRemove).toHaveBeenNthCalledWith(2, 1);
    expect(getItems()).toHaveLength(2);

    // "Design work" and "Docs work" are what survive
    await user.click(getDeleteItemButton(2));

    expect(getDialog()).toHaveTextContent('"Docs work"');
  });

  // Type of GTU is the exception: its card can be open on any item, so each open card
  // carries the (shared) column switch. These items have no code, so their cards are shut.
  it("only offers the 'Show in PDF' column switches on the first item", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 2,
      itemNames: ITEM_NAMES,
      itemOverrides: { typeOfGTU: "" },
    });

    const first = await openItemDialog({ user, itemNumber: 1 });

    expect(
      within(first).getAllByRole("switch", { name: /Show the .* Column/ })
        .length,
    ).toBeGreaterThan(0);

    await user.click(within(first).getByRole("button", { name: "Cancel" }));

    const second = await openItemDialog({ user, itemNumber: 2 });

    expect(within(second).queryByRole("switch")).not.toBeInTheDocument();
  });

  it("renames a column for every item from any item's dialog, on Save", async () => {
    const user = userEvent.setup();
    let getValues: (() => InvoiceData) | undefined;

    renderInvoiceItems({
      itemCount: 2,
      onFormReady: (getFormValues) => {
        getValues = getFormValues;
      },
    });

    const second = await openItemDialog({ user, itemNumber: 2 });

    // the same pencils as item 1: four fields, the tax and the three amounts
    expect(
      within(second).getAllByRole("button", { name: /^Rename/ }),
    ).toHaveLength(8);

    await user.click(within(second).getByTestId("quantityPdfLabelButton"));

    const menu = screen.getByTestId("quantityPdfLabelMenu");

    expect(menu).toHaveTextContent("Shared by all items.");

    await user.type(within(menu).getByRole("textbox"), "Hours");
    await user.click(within(menu).getByRole("button", { name: "Done" }));

    // a draft until the item is saved, like the rest of the dialog
    expect(getValues?.().quantityColumnLabel ?? "").toBe("");

    await saveItemDialog(user);

    expect(getValues?.().quantityColumnLabel).toBe("Hours");

    const first = await openItemDialog({ user, itemNumber: 1 });

    expect(
      within(first).getByRole("spinbutton", { name: "Hours" }),
    ).toBeInTheDocument();
  });

  it("doesn't mention other items while the invoice has only one", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });
    await user.click(screen.getByTestId("quantityPdfLabelButton"));

    expect(screen.getByTestId("quantityPdfLabelMenu")).not.toHaveTextContent(
      "all items",
    );
  });

  it("renames only what the Stripe template prints", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2, template: "stripe" });

    const second = await openItemDialog({ user, itemNumber: 2 });

    expect(
      within(second).getByTestId("stripeAmountPdfLabelButton"),
    ).toBeInTheDocument();
    expect(
      within(second).queryByTestId("netPdfLabelButton"),
    ).not.toBeInTheDocument();
  });
});

/** Money is written with no-break grouping spaces, so compare with plain spaces. */
function getAmountText(testId: string) {
  return screen.getByTestId(testId).textContent?.replaceAll("\u00A0", " ");
}

describe("InvoiceItems unit price preview", () => {
  afterEach(() => {
    cleanup();
  });

  it("writes the price as the PDF does, and in words, under the field", () => {
    renderInvoiceItems({ itemCount: 1, itemOverrides: { netPrice: 12_345.5 } });

    const preview = screen.getByText(/^Preview:/);

    expect(preview).toHaveTextContent(/12,345\.50 EUR/);
    expect(preview).toHaveTextContent(/EUR 50\/100\)$/);
  });

  it("follows the invoice's number format", () => {
    renderInvoiceItems({
      itemCount: 1,
      numberFormatLocale: "de",
      itemOverrides: { netPrice: 12_345.5 },
    });

    expect(screen.getByText(/^Preview:/)).toHaveTextContent(/12\.345,50 EUR/);
  });
});

describe("InvoiceItems duplicate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("opens a dialog filled in from the item, and adds the copy right after it", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 2,
      itemNames: { 0: "Design work", 1: "Backend work" },
    });

    await user.click(
      screen.getByRole("button", { name: "Duplicate Invoice Item 1" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Duplicate item 1",
    });
    const name = within(dialog).getByRole("textbox", { name: "Name" });

    expect(name).toHaveValue("Design work");
    expect(
      within(dialog).getByRole("spinbutton", { name: "Unit price" }),
    ).toHaveValue(MOCK_INVOICE_ITEM_DATA.netPrice);

    await user.clear(name);
    await user.type(name, "Design work, May");
    await saveItemDialog(user);

    const items = getItems();

    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Design work");
    expect(items[0]).not.toHaveTextContent("May");
    expect(items[1]).toHaveTextContent("Design work, May");
    expect(items[2]).toHaveTextContent("Backend work");
    expect(trackEvent).toHaveBeenCalledWith({
      event: "duplicate_invoice_item",
    });
    expect(trackEvent).not.toHaveBeenCalledWith({ event: "add_invoice_item" });
    await vi.waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Edit Invoice Item 2" }),
      ).toHaveFocus();
    });
  });

  it("starts with the cursor at the end of the copy's name", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, itemNames: { 0: "Design work" } });

    await user.click(screen.getByRole("button", { name: "Duplicate item" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Duplicate item 1",
    });
    const name = within(dialog).getByRole<HTMLTextAreaElement>("textbox", {
      name: "Name",
    });

    await vi.waitFor(() => {
      expect(name).toHaveFocus();
    });
    expect(name.selectionStart).toBe("Design work".length);
    expect(name.selectionEnd).toBe("Design work".length);

    await user.keyboard(" copy");

    expect(name).toHaveValue("Design work copy");
  });

  it("copies the single item, and shows both as cards", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, itemNames: { 0: "Design work" } });

    await user.click(screen.getByRole("button", { name: "Duplicate item" }));
    await screen.findByRole("dialog", { name: "Duplicate item 1" });
    await saveItemDialog(user);

    expect(getItems()).toHaveLength(2);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("adds nothing when the copy is cancelled, without asking if it's unchanged", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2 });

    const duplicate = screen.getByRole("button", {
      name: "Duplicate Invoice Item 1",
    });

    await user.click(duplicate);

    const dialog = await screen.findByRole("dialog", {
      name: "Duplicate item 1",
    });

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await vi.waitFor(() => {
      expect(duplicate).toHaveFocus();
    });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(getItems()).toHaveLength(2);
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("cannot duplicate once the item limit is reached", () => {
    renderInvoiceItems({ itemCount: MOCK_MAX_INVOICE_ITEMS });

    expect(
      screen.getByRole("button", { name: "Duplicate Invoice Item 1" }),
    ).toBeDisabled();
  });
});

describe("InvoiceItems quantity and unit", () => {
  afterEach(() => {
    cleanup();
  });

  it("steps the quantity by one and keeps a typed fraction", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const quantity = screen.getByRole("spinbutton", { name: "Qty" });

    await user.click(
      screen.getByRole("button", { name: "Increase quantity of item 1" }),
    );
    expect(quantity).toHaveValue(3);

    await user.clear(quantity);
    await user.type(quantity, "1.5");
    await user.click(
      screen.getByRole("button", { name: "Increase quantity of item 1" }),
    );
    expect(quantity).toHaveValue(2.5);
  });

  it("stops stepping the quantity up before it passes the largest quantity allowed", () => {
    renderInvoiceItems({ itemCount: 1, itemOverrides: { amount: 999_999.5 } });

    expect(
      screen.getByRole("button", { name: "Increase quantity of item 1" }),
    ).toBeDisabled();
    cleanup();

    renderInvoiceItems({ itemCount: 1, itemOverrides: { amount: 999_998.99 } });

    expect(
      screen.getByRole("button", { name: "Increase quantity of item 1" }),
    ).toBeEnabled();
  });

  it("does not step the quantity below zero", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, itemOverrides: { amount: 1 } });

    const decrease = screen.getByRole("button", {
      name: "Decrease quantity of item 1",
    });

    await user.click(decrease);

    expect(screen.getByRole("spinbutton", { name: "Qty" })).toHaveValue(0);
    expect(decrease).toBeDisabled();
  });

  it("fills in the unit from a chip and marks the chip picked", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    expect(screen.getByRole("button", { name: "pcs" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "days" }));

    expect(screen.getByRole("textbox", { name: "Unit" })).toHaveValue("days");
    expect(screen.getByRole("button", { name: "days" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "pcs" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows a % suffix only while the tax rate is a number", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const rate = screen.getByRole("textbox", { name: "VAT rate" });

    expect(within(screen.getByTestId("itemVat0")).getByText("%")).toBeVisible();

    await user.clear(rate);
    await user.type(rate, "NP");

    expect(
      within(screen.getByTestId("itemVat0")).queryByText("%"),
    ).not.toBeInTheDocument();
  });

  // a decimal or numeric keypad has no letters on iOS, so a touch-only user couldn't type
  // a text rate such as OO, which the schema accepts
  it("asks touch devices for a keyboard with letters on the tax rate", () => {
    renderInvoiceItems({ itemCount: 1 });

    expect(screen.getByRole("textbox", { name: "VAT rate" })).toHaveAttribute(
      "inputmode",
      "text",
    );
  });
});

describe("InvoiceItems tax settings", () => {
  afterEach(() => {
    cleanup();
  });

  it("renames the tax from the first item's rate, and names it on every item", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(
      screen.getByRole("button", {
        name: "Rename the 'VAT rate' label in the PDF",
      }),
    );
    await user.click(screen.getByRole("button", { name: "GST" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(
      screen.getByRole("button", {
        name: "Rename the 'GST rate' label in the PDF",
      }),
    ).toHaveTextContent("GST rate");
    expect(
      screen.getByRole("textbox", { name: "GST rate" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Rename the 'GST amount' column in the PDF",
      }),
    ).toBeInTheDocument();

    const dialog = await openNewItemDialog(user);

    expect(
      within(dialog).getByTestId("itemTaxLabelPdfLabelButton"),
    ).toHaveTextContent("GST rate");
  });

  it("sets the rate from a chip and marks the chip that matches the value", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const rate = screen.getByRole("textbox", { name: "VAT rate" });

    // the mock item's rate is 23
    expect(screen.getByRole("button", { name: "23%" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "NP" }));

    expect(rate).toHaveValue("NP");
    expect(screen.getByRole("button", { name: "NP" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "23%" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "8%" }));

    expect(rate).toHaveValue("8");
  });

  it("marks a chip for a typed rate too, and none for a rate without a chip", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const rate = screen.getByRole("textbox", { name: "VAT rate" });

    await user.clear(rate);
    await user.type(rate, "5");

    expect(screen.getByRole("button", { name: "5%" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.type(rate, "0");

    const chips = within(
      screen.getByRole("group", { name: "Common rates for item 1" }),
    ).getAllByRole("button");

    for (const chip of chips) {
      expect(chip).toHaveAttribute("aria-pressed", "false");
    }
  });
});

describe("InvoiceItems calculated amounts", () => {
  afterEach(() => {
    cleanup();
  });

  it.each([
    [
      "en",
      "default",
      { net: "201.00 EUR", vat: "46.23 EUR", preTax: "247.23 EUR" },
    ],
    [
      "de",
      "default",
      { net: "201,00 EUR", vat: "46,23 EUR", preTax: "247,23 EUR" },
    ],
    ["en", "stripe", { net: "€201.00", vat: "€46.23", preTax: "€247.23" }],
  ] as const)(
    "writes them in the '%s' number format for the '%s' template",
    (numberFormatLocale, template, expected) => {
      renderInvoiceItems({ itemCount: 1, numberFormatLocale, template });

      expect(getAmountText("itemNetAmount0")).toBe(expected.net);
      expect(getAmountText("itemVatAmount0")).toBe(expected.vat);
      expect(getAmountText("itemPreTaxAmount0")).toBe(expected.preTax);
    },
  );

  it("adds a discount line only when the discount takes something off", () => {
    renderInvoiceItems({ itemCount: 1 });

    expect(
      screen.queryByTestId("itemDiscountSummary0"),
    ).not.toBeInTheDocument();
    cleanup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: {
        discountValue: 10,
        discountAmount: 20.1,
        netAmount: 180.9,
      },
    });

    expect(getAmountText("itemDiscountSummary0")).toBe(
      "Discount 10%of 201.00 EUR subtotal−20.10 EUR",
    );
  });

  it("names the discount with its PDF label when it has one", () => {
    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: {
        discountValue: 10,
        discountAmount: 20.1,
        // what the totals sync writes: the line after its discount
        netAmount: 180.9,
        discountLabel: "Loyalty discount",
      },
    });

    expect(getAmountText("itemDiscountSummary0")).toBe(
      "Loyalty discount 10%of 201.00 EUR subtotal−20.10 EUR",
    );
  });

  it("writes a fixed-amount discount as money", () => {
    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: {
        discountType: "amount",
        discountValue: 25,
        discountAmount: 25,
        netAmount: 176,
      },
    });

    expect(getAmountText("itemDiscountSummary0")).toBe(
      "Discountof 201.00 EUR subtotal−25.00 EUR",
    );
  });

  it("leaves an invalid rate out of the discount line, and marks the field invalid", () => {
    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: {
        discountValue: 500,
        discountAmount: 20.1,
        netAmount: 180.9,
      },
      errors: {
        items: [
          {
            discountValue: {
              type: "custom",
              message: "Discount must be between 0 and 100%",
            },
          },
        ],
      },
    });

    // the savings are still the last valid calculation's, so no "500%" beside them
    expect(getAmountText("itemDiscountSummary0")).toBe(
      "Discountof 201.00 EUR subtotal−20.10 EUR",
    );

    const value = screen.getByRole("spinbutton", { name: "Discount value" });

    expect(value).toHaveAttribute("aria-invalid", "true");
    expect(value).toHaveAccessibleDescription(
      "Discount must be between 0 and 100%",
    );
  });

  // while the price is invalid (cleared to retype it), the totals sync keeps the last valid
  // amounts; a subtotal from the live fields would read "0.00 EUR subtotal −20.10 EUR"
  it("keeps the discount line's subtotal and savings from the same calculation", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: {
        discountValue: 10,
        discountAmount: 20.1,
        netAmount: 180.9,
      },
    });

    await user.clear(screen.getByRole("spinbutton", { name: "Unit price" }));

    expect(getAmountText("itemDiscountSummary0")).toBe(
      "Discount 10%of 201.00 EUR subtotal−20.10 EUR",
    );
  });
});

/** The custom column's pill on an item: "Custom column" until the column has a name. */
function getCustomColumnPill(name = "Custom column") {
  return screen.getByRole("button", { name });
}

/** The pill that adds another custom column on the item at `index`, or null. */
function getAddAnotherColumnPill(index: number) {
  return screen.queryByTestId(`addAnotherItemCustomColumn${index}`);
}

/** The column's shared "In PDF" switch, as an open card on item `itemNumber` shows it. */
function getCustomColumnSwitch(itemNumber = 1) {
  return screen.getByRole("switch", {
    name: `Show the custom column in the PDF for item ${itemNumber}`,
  });
}

describe("InvoiceItems custom column", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps the column behind a pill while the item has no value", () => {
    renderInvoiceItems({ itemCount: 1, itemOverrides: { typeOfGTU: "" } });

    expect(getCustomColumnPill()).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Column name" }),
    ).not.toBeInTheDocument();
  });

  it("asks for the column's name, focuses it and turns the column on", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { typeOfGTU: "", typeOfGTUFieldIsVisible: false },
    });

    await user.click(getCustomColumnPill());

    await vi.waitFor(() => {
      expect(
        screen.getByRole("textbox", { name: "Column name" }),
      ).toHaveFocus();
    });
    expect(screen.getByRole("textbox", { name: "Value" })).toBeInTheDocument();
    expect(getCustomColumnSwitch()).toBeChecked();
    // the column has no name yet, so the event has none to report
    expect(trackEvent).toHaveBeenCalledWith({
      event: "add_item_custom_column",
      data: { column_name: undefined, column_position: 1 },
    });
  });

  it("names the other items' pills after the column, and asks them only for a value", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2, itemOverrides: { typeOfGTU: "" } });

    await openItemDialog({ user, itemNumber: 1 });
    await user.click(getCustomColumnPill());
    await user.type(
      screen.getByRole("textbox", { name: "Column name" }),
      "Project code",
    );

    await saveItemDialog(user);
    await openItemDialog({ user, itemNumber: 2 });

    // item 2's pill now names the column; its card asks only for the value
    await user.click(getCustomColumnPill("Project code"));

    expect(
      screen.queryByRole("textbox", { name: "Column name" }),
    ).not.toBeInTheDocument();
    await vi.waitFor(() => {
      expect(
        screen.getByRole("textbox", { name: "Project code" }),
      ).toHaveFocus();
    });
    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "add_item_custom_column",
      data: { column_name: "Project code", column_position: 1 },
    });
  });

  it('opens an item that already has a value, and keeps "Type of GTU" while the column has no name', () => {
    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { typeOfGTU: "GTU_01" },
    });

    expect(screen.getByRole("textbox", { name: "Value" })).toHaveValue(
      "GTU_01",
    );
    // an invoice from before columns had names still prints its old header
    expect(
      screen.getByText(/Left empty, it prints .Type of GTU./),
    ).toBeVisible();
  });

  it("removes the last value: the column leaves the PDF and its name is forgotten", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, itemOverrides: { typeOfGTU: "" } });

    await user.click(getCustomColumnPill());
    await user.type(
      screen.getByRole("textbox", { name: "Column name" }),
      "SKU",
    );
    await user.type(screen.getByRole("textbox", { name: "Value" }), "A-1");
    await user.click(
      screen.getByRole("button", {
        name: "Remove the custom column value from item 1",
      }),
    );

    await vi.waitFor(() => {
      expect(getCustomColumnPill()).toHaveFocus();
    });
    expect(trackEvent).toHaveBeenCalledWith({
      event: "remove_item_custom_column",
      data: { column_position: 1 },
    });

    await user.click(getCustomColumnPill());

    expect(screen.getByRole("textbox", { name: "Column name" })).toHaveValue(
      "",
    );
    expect(screen.getByRole("textbox", { name: "Value" })).toHaveValue("");
  });

  it("keeps the column on while another item still has a value", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 2,
      itemOverrides: { typeOfGTU: "GTU_01", typeOfGTUFieldIsVisible: true },
    });

    await openItemDialog({ user, itemNumber: 2 });
    await user.click(
      screen.getByRole("button", {
        name: "Remove the custom column value from item 2",
      }),
    );
    await saveItemDialog(user);
    await openItemDialog({ user, itemNumber: 1 });

    expect(getCustomColumnSwitch()).toBeChecked();
  });

  it("offers another column once the first has a name, and names it separately", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2, itemOverrides: { typeOfGTU: "" } });

    await openItemDialog({ user, itemNumber: 1 });

    // no second column while the first has no name: its pill already reads "Custom column"
    expect(getAddAnotherColumnPill(0)).toBeNull();

    await user.click(getCustomColumnPill());
    await user.type(
      screen.getByRole("textbox", { name: "Column name" }),
      "Project code",
    );
    await user.click(getAddAnotherColumnPill(0)!);

    // the new column's card opens on item 1, asking for its name
    const secondCard = screen.getByTestId("itemCustomColumn0-1");

    await vi.waitFor(() => {
      expect(
        within(secondCard).getByRole("textbox", { name: "Column name" }),
      ).toHaveFocus();
    });
    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "add_item_custom_column",
      data: { column_name: undefined, column_position: 2 },
    });

    await user.type(
      within(secondCard).getByRole("textbox", { name: "Column name" }),
      "SKU",
    );

    await saveItemDialog(user);

    // item 2 offers both columns by name, and room for a third
    const secondItem = await openItemDialog({ user, itemNumber: 2 });

    expect(
      within(secondItem).getByRole("button", { name: "Project code" }),
    ).toBeInTheDocument();
    expect(
      within(secondItem).getByRole("button", { name: "SKU" }),
    ).toBeInTheDocument();
    expect(getAddAnotherColumnPill(1)).toBeInTheDocument();
  });

  it("stops offering another column at the limit", () => {
    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { typeOfGTU: "A", extraCustomColumnValues: ["B", "C"] },
      formOverrides: {
        customColumnLabel: "Project code",
        extraCustomColumns: [
          { label: "SKU", isVisible: true },
          { label: "PO line", isVisible: true },
        ],
      },
    });

    expect(screen.getByDisplayValue("A")).toBeInTheDocument();
    expect(screen.getByDisplayValue("B")).toBeInTheDocument();
    expect(screen.getByDisplayValue("C")).toBeInTheDocument();
    expect(getAddAnotherColumnPill(0)).toBeNull();
  });

  it("moves a value's error along with it when an earlier column is removed", async () => {
    const user = userEvent.setup();
    const tooLong = "y".repeat(51);

    renderInvoiceItems({
      itemCount: 1,
      validate: true,
      itemOverrides: { typeOfGTU: "A", extraCustomColumnValues: ["B", "C"] },
      formOverrides: {
        customColumnLabel: "Project code",
        extraCustomColumns: [
          { label: "SKU", isVisible: true },
          { label: "PO line", isVisible: true },
        ],
      },
    });

    // the third column's value goes over the limit
    const thirdValue = screen.getByDisplayValue("C");

    await user.clear(thirdValue);
    await user.type(thirdValue, tooLong);

    expect(
      await screen.findByText("Value must not exceed 50 characters"),
    ).toBeInTheDocument();

    // removing the second column moves it into the second column's place
    await user.click(
      screen.getByRole("button", {
        name: "Remove custom column 2 value from item 1",
      }),
    );

    const movedValue = screen.getByDisplayValue(tooLong);

    await vi.waitFor(() => {
      expect(movedValue).toHaveClass("border-red-500");
    });
    expect(
      within(screen.getByTestId("itemCustomColumn0-1")).getByText(
        "Value must not exceed 50 characters",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Value must not exceed 50 characters"),
    ).toHaveLength(1);
  });

  it("removes a later column altogether with its last value, keeping the next one's values", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { typeOfGTU: "A", extraCustomColumnValues: ["B", "C"] },
      formOverrides: {
        customColumnLabel: "Project code",
        extraCustomColumns: [
          { label: "SKU", isVisible: true },
          { label: "PO line", isVisible: true },
        ],
      },
    });

    await user.click(
      screen.getByRole("button", {
        name: "Remove custom column 2 value from item 1",
      }),
    );

    // "PO line" moves up to the second column, its value with it
    expect(screen.queryByDisplayValue("SKU")).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue("B")).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId("itemCustomColumn0-1")).getByRole("textbox", {
        name: "Column name",
      }),
    ).toHaveValue("PO line");
    expect(screen.getByDisplayValue("C")).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith({
      event: "remove_item_custom_column",
      data: { column_position: 2 },
    });
    // there is room again, and focus lands on the pill that adds a column
    await vi.waitFor(() => {
      expect(getAddAnotherColumnPill(0)).toHaveFocus();
    });
  });

  it("lets a name or value run past its limit, highlighting the field until it fits", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      validate: true,
      itemOverrides: { typeOfGTU: "A", extraCustomColumnValues: ["B"] },
      formOverrides: {
        customColumnLabel: "Project code",
        extraCustomColumns: [{ label: "SKU", isVisible: true }],
      },
    });

    const firstName = screen.getByDisplayValue("Project code");

    await user.clear(firstName);
    await user.type(firstName, "x".repeat(31));

    // typed in full, not cut off at the limit, and marked as wrong
    expect(firstName).toHaveValue("x".repeat(31));
    expect(
      await screen.findByText("Column name must not exceed 30 characters"),
    ).toBeInTheDocument();
    expect(firstName).toHaveClass("border-red-500");

    const secondValue = screen.getByDisplayValue("B");

    await user.clear(secondValue);
    await user.type(secondValue, "y".repeat(51));

    expect(
      await screen.findByText("Value must not exceed 50 characters"),
    ).toBeInTheDocument();
    expect(secondValue).toHaveClass("border-red-500");

    await user.type(firstName, "{Backspace}");
    await user.type(secondValue, "{Backspace}");

    await vi.waitFor(() => {
      expect(firstName).not.toHaveClass("border-red-500");
      expect(secondValue).not.toHaveClass("border-red-500");
    });
  });

  it("leaves no error behind for a column added where one was removed", async () => {
    const user = userEvent.setup();
    const tooLong = "y".repeat(51);

    renderInvoiceItems({
      itemCount: 1,
      validate: true,
      itemOverrides: { typeOfGTU: "A", extraCustomColumnValues: ["B", "C"] },
      formOverrides: {
        customColumnLabel: "Project code",
        extraCustomColumns: [
          { label: "SKU", isVisible: true },
          { label: "PO line", isVisible: true },
        ],
      },
    });

    const thirdValue = screen.getByDisplayValue("C");

    await user.clear(thirdValue);
    await user.type(thirdValue, tooLong);

    expect(
      await screen.findByText("Value must not exceed 50 characters"),
    ).toBeInTheDocument();

    // the second column goes, the over-limit value moves into its place and is fixed
    await user.click(
      screen.getByRole("button", {
        name: "Remove custom column 2 value from item 1",
      }),
    );

    const movedValue = screen.getByDisplayValue(tooLong);

    await user.clear(movedValue);
    await user.type(movedValue, "PO-9");

    await vi.waitFor(() => {
      expect(
        screen.queryByText("Value must not exceed 50 characters"),
      ).not.toBeInTheDocument();
    });

    // a new third column opens empty, without the error its slot had before
    await user.click(getAddAnotherColumnPill(0)!);

    expect(
      await screen.findByTestId("itemCustomColumn0-2"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Value must not exceed 50 characters"),
    ).not.toBeInTheDocument();
  });

  it("forgets a name's error along with the name when the last value goes", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      validate: true,
      itemOverrides: { typeOfGTU: "A" },
      formOverrides: { customColumnLabel: "Project code" },
    });

    const name = screen.getByDisplayValue("Project code");

    await user.clear(name);
    await user.type(name, "x".repeat(31));

    expect(
      await screen.findByText("Column name must not exceed 30 characters"),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Remove the custom column value from item 1",
      }),
    );
    await user.click(getCustomColumnPill());

    expect(screen.getByRole("textbox", { name: "Column name" })).toHaveValue(
      "",
    );
    await vi.waitFor(() => {
      expect(
        screen.queryByText("Column name must not exceed 30 characters"),
      ).not.toBeInTheDocument();
    });
  });

  it("reports a column's name once it is typed, with the column's position", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, itemOverrides: { typeOfGTU: "" } });

    await user.click(getCustomColumnPill());
    await user.type(
      screen.getByRole("textbox", { name: "Column name" }),
      "  Project code ",
    );
    await user.tab();

    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "name_item_custom_column",
      data: { column_name: "Project code", column_position: 1 },
    });

    // the second column is reported as such
    await user.click(getAddAnotherColumnPill(0)!);

    const secondName = within(
      await screen.findByTestId("itemCustomColumn0-1"),
    ).getByRole("textbox", { name: "Column name" });

    await user.type(secondName, "SKU");
    await user.tab();

    expect(trackEvent).toHaveBeenLastCalledWith({
      event: "name_item_custom_column",
      data: { column_name: "SKU", column_position: 2 },
    });
  });

  it("doesn't report a name left as it was, or one over the limit", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { typeOfGTU: "A" },
      formOverrides: { customColumnLabel: "Project code" },
    });

    const name = screen.getByDisplayValue("Project code");

    // focused and left unchanged
    await user.click(name);
    await user.tab();

    await user.clear(name);
    await user.type(name, "x".repeat(31));
    await user.tab();

    // 30 letters fit once trimmed, but the schema counts the space and rejects it
    await user.clear(name);
    await user.type(name, ` ${"x".repeat(30)}`);
    await user.tab();

    expect(vi.mocked(trackEvent).mock.calls).not.toContainEqual([
      expect.objectContaining({ event: "name_item_custom_column" }),
    ]);
  });

  it("reports a name going over the limit once each time it crosses it", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { typeOfGTU: "A" },
      formOverrides: { customColumnLabel: "Project code" },
    });

    const name = screen.getByDisplayValue("Project code");

    await user.clear(name);
    // 30 characters fit; the 31st crosses the limit, the 32nd stays over it
    await user.type(name, "x".repeat(32));
    // back under, then over again
    await user.type(name, "{Backspace}{Backspace}");
    await user.type(name, "y");

    const tooLongCalls = vi.mocked(trackEvent).mock.calls.filter(([call]) => {
      return call.event === "custom_column_name_too_long";
    });

    expect(tooLongCalls).toEqual([
      [{ event: "custom_column_name_too_long", data: { column_position: 1 } }],
      [{ event: "custom_column_name_too_long", data: { column_position: 1 } }],
    ]);
  });

  it("offers the custom column on the Stripe template too", () => {
    renderInvoiceItems({
      itemCount: 1,
      template: "stripe",
      itemOverrides: { typeOfGTU: "" },
    });

    expect(getCustomColumnPill()).toBeInTheDocument();
  });
});

describe("InvoiceItems discount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps the discount collapsed behind a button when the item has none", () => {
    renderInvoiceItems({ itemCount: 1 });

    expect(
      screen.getByRole("button", { name: "Add discount" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Discount value")).not.toBeInTheDocument();
  });

  it("scrolls to the error when Save finds a discount over 100%", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockReturnValue(undefined);

    renderInvoiceItems({ itemCount: 2 });

    const dialog = await openItemDialog({ user, itemNumber: 2 });

    await user.click(
      within(dialog).getByRole("button", { name: "Add discount" }),
    );
    await user.type(within(dialog).getByLabelText("Discount value"), "150");
    scrollIntoView.mockClear();
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    const error = within(dialog).getByText(
      "Discount must be between 0 and 100%",
    );

    await vi.waitFor(() => {
      expect(scrollIntoView.mock.contexts).toContain(error);
    });
    expect(dialog).toBeInTheDocument();

    scrollIntoView.mockRestore();
  });

  it("opens the discount fields and focuses the value", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("button", { name: "Add discount" }));

    expect(screen.getByLabelText("Discount value")).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Percentage" })).toBeChecked();
    expect(screen.getByLabelText(/^Label in PDF/)).toHaveValue("");
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith({
      event: "add_item_discount",
    });
  });

  it("switches between a percentage and a fixed amount", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("button", { name: "Add discount" }));
    await user.click(screen.getByRole("radio", { name: "Fixed amount" }));

    expect(screen.getByRole("radio", { name: "Fixed amount" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Percentage" })).not.toBeChecked();
    expect(trackEvent).toHaveBeenCalledWith({
      event: "change_item_discount_type",
      data: { discount_type: "amount" },
    });
  });

  it("moves between discount types with the arrow keys, as one tab stop", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("button", { name: "Add discount" }));

    const percentage = screen.getByRole("radio", { name: "Percentage" });
    const fixedAmount = screen.getByRole("radio", { name: "Fixed amount" });

    expect(percentage).toHaveAttribute("tabindex", "0");
    expect(fixedAmount).toHaveAttribute("tabindex", "-1");

    percentage.focus();
    await user.keyboard("{ArrowRight}");

    expect(fixedAmount).toBeChecked();
    expect(fixedAmount).toHaveFocus();

    // wraps around
    await user.keyboard("{ArrowRight}");

    expect(percentage).toBeChecked();
    expect(percentage).toHaveFocus();
  });

  it("takes both a percentage and a fixed amount as numbers", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("button", { name: "Add discount" }));

    expect(screen.getByLabelText("Discount value")).toHaveAttribute(
      "type",
      "number",
    );

    await user.click(screen.getByRole("radio", { name: "Fixed amount" }));

    expect(screen.getByLabelText("Discount value")).toHaveAttribute(
      "type",
      "number",
    );
  });

  it("clears the value when switching between a percentage and a fixed amount", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("button", { name: "Add discount" }));
    await user.type(screen.getByLabelText("Discount value"), "10");

    expect(screen.getByLabelText("Discount value")).toHaveValue(10);

    await user.click(screen.getByRole("radio", { name: "Fixed amount" }));

    expect(screen.getByLabelText("Discount value")).toHaveValue(null);

    // picking the type that is already selected keeps the value
    await user.type(screen.getByLabelText("Discount value"), "50");
    await user.click(screen.getByRole("radio", { name: "Fixed amount" }));

    expect(screen.getByLabelText("Discount value")).toHaveValue(50);
    // re-picking the selected type is not a change
    expect(trackEvent).toHaveBeenCalledTimes(2);
  });

  it("explains a percentage and a fixed amount before a value is entered", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    await user.click(screen.getByRole("button", { name: "Add discount" }));

    expect(
      screen.getByText(
        "Enter a percentage from 0 to 100. It applies to the line total, before tax.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Fixed amount" }));

    expect(
      screen.getByText(
        "Enter an amount up to the line total. It applies once to the whole line, not per unit.",
      ),
    ).toBeInTheDocument();
  });

  it("says there is nothing to discount while the line total is 0", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, itemOverrides: { netPrice: 0 } });

    await user.click(screen.getByRole("button", { name: "Add discount" }));

    expect(
      screen.getByText(
        "The line total (Qty × Unit price) is 0, so there's nothing to discount yet.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Enter a percentage from 0 to 100/),
    ).not.toBeInTheDocument();
  });

  it("starts open for an item that already has a discount", () => {
    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: {
        discountType: "amount",
        discountValue: 50,
        discountLabel: "Charitable donation",
      },
    });

    expect(screen.getByLabelText("Discount value")).toHaveValue(50);
    expect(screen.getByLabelText("Discount value")).not.toHaveFocus();
    expect(screen.getByLabelText(/^Label in PDF/)).toHaveValue(
      "Charitable donation",
    );
    expect(screen.getByRole("radio", { name: "Fixed amount" })).toBeChecked();
  });

  it("clears the discount on remove and hands focus back to the add button", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 1,
      itemOverrides: { discountValue: 10, discountLabel: "Loyalty" },
    });

    await user.click(screen.getByRole("button", { name: "Remove discount" }));

    const addButton = await screen.findByRole("button", {
      name: "Add discount",
    });
    await vi.waitFor(() => {
      expect(addButton).toHaveFocus();
    });
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith({
      event: "remove_item_discount",
    });

    // reopening shows the cleared fields, not the removed discount
    await user.click(addButton);

    // the cleared zero shows as the empty placeholder
    expect(screen.getByLabelText("Discount value")).toHaveValue(null);
    expect(screen.getByLabelText(/^Label in PDF/)).toHaveValue("");
  });
});

describe("InvoiceItems validation errors", () => {
  afterEach(() => {
    cleanup();
  });

  it.each([
    ["-1", "Amount must be >= 0", "Qty"],
    ["1000000", "Amount must not exceed 999 999.99", "Qty"],
    ["-100", "Net price must be >= 0", "Unit price"],
    ["1000000000000", "Net price must not exceed 1 billion", "Unit price"],
  ] as const)(
    "shows %j's error %j under the field and clears it once the value is valid",
    async (invalidValue, message, name) => {
      const user = userEvent.setup();

      renderInvoiceItems({ itemCount: 1, validate: true });

      const input = screen.getByRole("spinbutton", { name });
      await user.clear(input);
      await user.type(input, invalidValue);

      expect(await screen.findByText(message)).toBeInTheDocument();

      await user.clear(input);
      await user.type(input, "1");

      await vi.waitFor(() => {
        expect(screen.queryByText(message)).not.toBeInTheDocument();
      });
    },
  );

  it("shows the VAT error for an out-of-range rate and accepts text rates", async () => {
    const user = userEvent.setup();
    const message =
      "Tax rate must be a number between 0-100 or any text (i.e. NP, OO, etc).";

    renderInvoiceItems({ itemCount: 1, validate: true });

    const vatInput = screen.getByRole("textbox", { name: "VAT rate" });
    await user.clear(vatInput);
    await user.type(vatInput, "101");

    expect(await screen.findByText(message)).toBeInTheDocument();

    await user.clear(vatInput);
    await user.type(vatInput, "NP");

    await vi.waitFor(() => {
      expect(screen.queryByText(message)).not.toBeInTheDocument();
    });
  });
});

describe("InvoiceItems cards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    screenSize.isPhone = false;
  });

  it("edits a single item in place on desktop, and in a card on a phone", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    expect(screen.queryByText(/^1 item ·/)).not.toBeInTheDocument();
    cleanup();

    screenSize.isPhone = true;
    renderInvoiceItems({ itemCount: 1, template: "stripe" });

    expect(
      screen.queryByRole("textbox", { name: "Name" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("1 item · €247.23")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Delete Invoice Item 1" }),
    ).not.toBeInTheDocument();

    const dialog = await openItemDialog({ user, itemNumber: 1 });

    expect(within(dialog).getByRole("textbox", { name: "Name" })).toHaveValue(
      "Product A",
    );
  });

  it("shows the item's name, amount and line, and opens it from its summary too", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 2,
      itemNames: { 1: "Code review for the payments module" },
      template: "stripe",
    });

    expect(screen.getByText("2 items · €494.46")).toBeInTheDocument();

    const card = getItem(2);

    expect(card).toHaveTextContent("Code review for the payments module");
    expect(card).toHaveTextContent("€247.23");
    expect(card).toHaveTextContent("2 pcs × €100.50 · VAT 23%");

    await user.click(screen.getByTestId("invoiceItemSummary1"));

    expect(
      await screen.findByRole("dialog", { name: "Edit item 2" }),
    ).toBeInTheDocument();
  });

  it("lists an item's errors in place of its amount", () => {
    renderInvoiceItems({
      itemCount: 2,
      errors: {
        items: [
          undefined,
          {
            netPrice: { type: "custom", message: "Unit price is required" },
            vat: { type: "custom", message: "VAT rate is required" },
          },
        ],
      } as FieldErrors<InvoiceData>,
    });

    const card = getItem(2);

    expect(card).toHaveTextContent("—");
    expect(card).not.toHaveTextContent("247.23");
    expect(
      within(card).getByText("Unit price is required"),
    ).toBeInTheDocument();
    expect(within(card).getByText("VAT rate is required")).toBeInTheDocument();
  });

  it("goes back to editing in place once a single item is left", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 2,
      itemNames: { 0: "Design work", 1: "Backend work" },
    });

    await user.click(getDeleteItemButton(1));
    await user.click(screen.getByRole("button", { name: "Delete Item 1" }));

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "Backend work",
    );
  });

  it("collapses a single item to a card, and Edit opens it in place again", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const name = screen.getByRole("textbox", { name: "Name" });

    await user.clear(name);
    await user.type(name, "Design work");
    await user.click(getCollapseButton());

    expect(
      screen.queryByRole("textbox", { name: "Name" }),
    ).not.toBeInTheDocument();
    expect(getItem(1)).toHaveTextContent("Design work");
    expect(screen.getByText(/^1 item ·/)).toBeInTheDocument();

    const editButton = screen.getByRole("button", {
      name: "Edit Invoice Item 1",
    });

    expect(editButton).toHaveFocus();
    await user.click(editButton);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "Design work",
    );
    expect(getCollapseButton()).toHaveFocus();
  });

  it("remembers whether the single item was collapsed", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });
    await user.click(getCollapseButton());
    cleanup();

    renderInvoiceItems({ itemCount: 1 });
    expect(
      screen.queryByRole("textbox", { name: "Name" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByTestId("invoiceItemSummary0"));
    cleanup();

    renderInvoiceItems({ itemCount: 1 });
    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
  });

  it("shows a collapsed item's errors on its card", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, validate: true });
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "a".repeat(501) },
    });
    await screen.findByText("Item name must not exceed 500 characters");
    await user.click(getCollapseButton());

    expect(
      within(getItem(1)).getByText("Item name must not exceed 500 characters"),
    ).toBeInTheDocument();
    expect(getItem(1)).toHaveTextContent("—");
  });

  it("opens the dialog on a phone, and with several items, even after a collapse", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });
    await user.click(getCollapseButton());
    cleanup();

    renderInvoiceItems({ itemCount: 2 });
    expect(await openItemDialog({ user, itemNumber: 1 })).toBeInTheDocument();
    cleanup();

    screenSize.isPhone = true;
    renderInvoiceItems({ itemCount: 1 });
    expect(await openItemDialog({ user, itemNumber: 1 })).toBeInTheDocument();
  });
});

describe("InvoiceItems item dialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    screenSize.isPhone = false;
  });

  it("adds an item with its amounts, and shows every item as a card", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, template: "stripe" });

    const dialog = await openNewItemDialog(user);
    const name = within(dialog).getByRole("textbox", { name: "Name" });

    expect(name).toHaveFocus();
    // the item being edited in place stays as it is behind the dialog
    expect(document.querySelector("#itemName0")).toBeInTheDocument();

    await user.type(name, "Design review");
    await user.click(within(dialog).getByRole("button", { name: "hours" }));
    const price = within(dialog).getByRole("spinbutton", {
      name: "Unit price",
    });
    await user.clear(price);
    await user.type(price, "95");
    await user.click(within(dialog).getByRole("button", { name: "23%" }));

    expect(getAmountText("itemPreTaxAmount1")).toBe("€116.85");

    await saveItemDialog(user);

    expect(getItems()).toHaveLength(2);
    expect(getItem(2)).toHaveTextContent("Design review");
    expect(getItem(2)).toHaveTextContent("€116.85");
    expect(getItem(2)).toHaveTextContent("1 hours × €95.00 · VAT 23%");
    expect(document.querySelector("#itemName0")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Invoice Item 2" }),
    ).toHaveFocus();
  });

  it("adds nothing on Cancel, and leaves a single item in place", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openNewItemDialog(user);

    // nothing typed, so nothing to confirm
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getItems()).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    expect(getAddInvoiceItemButton()).toHaveFocus();
  });

  it("asks before dropping changes, and keeps them on 'Keep editing'", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2, itemNames: { 1: "Backend work" } });

    const dialog = await openItemDialog({ user, itemNumber: 2 });
    const name = within(dialog).getByRole("textbox", { name: "Name" });

    await user.clear(name);
    await user.type(name, "Something else");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Keep editing" }));

    expect(name).toHaveValue("Something else");

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Discard changes" }));

    expect(getItem(2)).toHaveTextContent("Backend work");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // and the next opening starts from the invoice, not the dropped draft
    const reopened = await openItemDialog({ user, itemNumber: 2 });

    expect(within(reopened).getByRole("textbox", { name: "Name" })).toHaveValue(
      "Backend work",
    );
  });

  it("doesn't ask when a value was retyped as it was", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2 });

    const dialog = await openItemDialog({ user, itemNumber: 2 });
    const quantity = within(dialog).getByRole("spinbutton", { name: "Qty" });

    await user.clear(quantity);
    await user.type(quantity, "2");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("doesn't save an invalid item, and moves to the field to fix", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1, validate: true });

    const dialog = await openNewItemDialog(user);
    const price = within(dialog).getByRole("spinbutton", {
      name: "Unit price",
    });

    await user.clear(price);
    await user.type(price, "-1");
    await user.click(within(dialog).getByRole("button", { name: "Add item" }));

    expect(
      await within(dialog).findByText("Net price must be >= 0"),
    ).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(price).toHaveFocus();
    });
    expect(dialog).toBeInTheDocument();
    expect(trackEvent).not.toHaveBeenCalledWith({ event: "add_invoice_item" });
  });

  it("shows a broken item's errors as it opens, and saves it past another item's", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({
      itemCount: 2,
      validate: true,
      itemOverrides: { netPrice: -1, discountValue: -5 },
    });

    const dialog = await openItemDialog({ user, itemNumber: 2 });

    expect(
      await within(dialog).findByText("Net price must be >= 0"),
    ).toBeInTheDocument();
    // a closed discount would hide the field holding the error
    const discount = within(dialog).getByRole("spinbutton", {
      name: "Discount value",
    });
    expect(discount).toHaveValue(-5);

    const price = within(dialog).getByRole("spinbutton", {
      name: "Unit price",
    });
    await user.clear(price);
    await user.type(price, "100");
    await user.clear(discount);
    await user.type(discount, "10");

    // item 1 is still broken, which is no reason to keep item 2 open
    await saveItemDialog(user);

    // 2 × 100 less 10%, plus 23% tax
    expect(getItem(2)).toHaveTextContent("221.40 EUR");
    expect(getItem(2)).toHaveTextContent("Discount");
  });

  it("keeps item 1's column names and switches on Save, and undoes them on Cancel", async () => {
    const user = userEvent.setup();
    const onFormReady = vi.fn<(getValues: () => InvoiceData) => void>();

    renderInvoiceItems({ itemCount: 2, onFormReady });

    const getFormValues = onFormReady.mock.calls[0][0];

    const changeColumns = async () => {
      const dialog = await openItemDialog({ user, itemNumber: 1 });

      await user.click(
        within(dialog).getByRole("switch", {
          name: "Show the 'Unit' Column in the PDF for item 1",
        }),
      );
      await user.click(
        within(dialog).getByRole("button", {
          name: "Rename the 'VAT rate' label in the PDF",
        }),
      );
      await user.click(screen.getByRole("button", { name: "GST" }));
      await user.click(screen.getByRole("button", { name: "Done" }));

      return dialog;
    };

    const cancelled = await changeColumns();

    await user.click(within(cancelled).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Discard changes" }));

    expect(getFormValues().taxLabelText).toBe("VAT");
    expect(getFormValues().items[0].unitFieldIsVisible).toBe(true);
    expect(getItem(2)).toHaveTextContent("VAT 23%");

    await changeColumns();
    await saveItemDialog(user);

    expect(getFormValues().taxLabelText).toBe("GST");
    expect(getFormValues().items[0].unitFieldIsVisible).toBe(false);
    expect(getItem(2)).toHaveTextContent("GST 23%");
  });

  it("drops a removed custom column's values from the other items too", async () => {
    const user = userEvent.setup();
    const onFormReady = vi.fn<(getValues: () => InvoiceData) => void>();

    renderInvoiceItems({
      itemCount: 2,
      onFormReady,
      itemOverrides: { typeOfGTU: "A", extraCustomColumnValues: ["", "C"] },
      formOverrides: {
        customColumnLabel: "Project code",
        extraCustomColumns: [
          { label: "SKU", isVisible: true },
          { label: "PO line", isVisible: true },
        ],
      },
    });

    const getFormValues = onFormReady.mock.calls[0][0];

    const dialog = await openItemDialog({ user, itemNumber: 1 });

    // "SKU" has no value on any item: opening it and removing it drops the column
    await user.click(within(dialog).getByRole("button", { name: "SKU" }));
    await user.click(
      within(dialog).getByRole("button", {
        name: "Remove custom column 2 value from item 1",
      }),
    );
    await saveItemDialog(user);

    const invoice = getFormValues();

    expect(invoice?.extraCustomColumns).toEqual([
      { label: "PO line", isVisible: true },
    ]);
    expect(
      invoice?.items.map((item) => {
        return item.extraCustomColumnValues;
      }),
    ).toEqual([["C"], ["C"]]);
  });
});

/** Opens the "Show in PDF" card's Edit dialog and returns it. */
async function openPdfOptionsDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Edit" }));

  return await screen.findByRole("dialog", {
    name: "Number column and VAT summary table",
  });
}

describe("InvoiceItems 'Show in PDF' Edit dialog", () => {
  afterEach(() => {
    cleanup();
  });

  it("renames the number column heading and the summary's rate and total", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openPdfOptionsDialog(user);

    await user.click(
      within(dialog).getByRole("button", {
        name: "Rename the 'No' column in the PDF",
      }),
    );
    await user.type(
      await screen.findByRole("textbox", { name: "Heading in the PDF" }),
      "#{Enter}",
    );

    await user.click(
      within(dialog).getByRole("button", {
        name: "Rename the 'Total' label in the PDF",
      }),
    );
    await user.type(
      await screen.findByRole("textbox", { name: "Label in the PDF" }),
      "Sum{Enter}",
    );

    expect(
      within(dialog).getByRole("button", {
        name: "Rename the '#' column in the PDF",
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", {
        name: "Rename the 'VAT rate' column in the PDF",
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", {
        name: "Rename the 'Sum' label in the PDF",
      }),
    ).toBeInTheDocument();
  });

  it("renames the summary's Net together with item 1's Net amount column", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openPdfOptionsDialog(user);

    // the summary's own default, shorter than the items table's
    await user.click(
      within(dialog).getByRole("button", {
        name: "Rename the 'Net' column in the PDF",
      }),
    );
    await user.type(
      await screen.findByRole("textbox", { name: "Heading in the PDF" }),
      "Subtotal{Enter}",
    );
    await user.click(within(dialog).getByRole("button", { name: "Done" }));

    // item 1's pencil renames the same field
    expect(screen.getByTestId("netPdfLabelButton")).toHaveAccessibleName(
      "Rename the 'Subtotal' column in the PDF",
    );
  });

  it("saves the summary's 'Net' suggestion for both tables", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openPdfOptionsDialog(user);
    const openNetMenu = async (name: string) => {
      await user.click(within(dialog).getByRole("button", { name }));
      return await screen.findByRole("group", { name: "Suggested headings" });
    };

    await user.click(
      within(await openNetMenu("Rename the 'Net' column in the PDF")).getByRole(
        "button",
        { name: "Subtotal" },
      ),
    );
    await user.keyboard("{Enter}");

    // "Net" is the summary's own default, but the field is shared, so picking it saves
    // the word rather than emptying the field and leaving "Net Amount" in the items
    await user.click(
      within(
        await openNetMenu("Rename the 'Subtotal' column in the PDF"),
      ).getByRole("button", { name: "Net" }),
    );
    await user.keyboard("{Enter}");
    await user.click(within(dialog).getByRole("button", { name: "Done" }));

    expect(screen.getByTestId("netPdfLabelButton")).toHaveAccessibleName(
      "Rename the 'Net' column in the PDF",
    );
  });

  it("notes the shared names under the summary's switch, also while it is off", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openPdfOptionsDialog(user);
    const note = within(dialog).getByText(
      /share their names with the items’ amount columns/,
    );
    expect(note).toHaveTextContent(
      "Net, VAT and Gross share their names with the items’ amount columns",
    );

    // under the summary's switch, before its labels, rather than under the title
    const summarySwitch = within(dialog).getByRole("switch", {
      name: "VAT summary table",
    });
    expect(
      summarySwitch.compareDocumentPosition(note) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      note.compareDocumentPosition(
        within(dialog).getByRole("button", {
          name: "Rename the 'Net' column in the PDF",
        }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(summarySwitch);

    expect(note).toBeVisible();
  });

  it("shares its switches with the card", async () => {
    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openPdfOptionsDialog(user);

    await user.click(
      within(dialog).getByRole("switch", { name: "VAT summary table" }),
    );
    await user.click(within(dialog).getByRole("button", { name: "Done" }));

    expect(
      screen.getByRole("switch", { name: /^VAT summary table/ }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("switch", { name: /^Number column/ }),
    ).toBeChecked();
  });

  it("isn't offered on the Stripe template, which prints neither part", () => {
    renderInvoiceItems({ itemCount: 1, template: "stripe" });

    expect(
      screen.queryByRole("button", { name: "Edit" }),
    ).not.toBeInTheDocument();
  });
});

describe("InvoiceItems dialog when the layout switches", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens again with the unsaved edits in the form that replaces this one", async () => {
    const user = userEvent.setup();
    const openItemDialogRef = { current: null };
    const getForm = (layout: string) => {
      return (
        <InvoiceItemsTestHarness
          key={layout}
          itemCount={2}
          openItemDialogRef={openItemDialogRef}
        />
      );
    };
    const { rerender } = render(getForm("phone"));

    await openItemDialog({ user, itemNumber: 2 });
    await user.clear(screen.getByRole("textbox", { name: "Name" }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Typed");

    rerender(getForm("desktop"));

    const dialog = await screen.findByRole("dialog", { name: "Edit item 2" });

    expect(within(dialog).getByRole("textbox", { name: "Name" })).toHaveValue(
      "Typed",
    );

    // still compared with the invoice, so closing asks first
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(getDialog()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Discard/ }));

    // and once closed, the next switch doesn't bring it back
    rerender(getForm("phone"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("saves edits made before and after the switch", async () => {
    const user = userEvent.setup();
    const openItemDialogRef = { current: null };
    const getForm = (layout: string) => {
      return (
        <InvoiceItemsTestHarness
          key={layout}
          itemCount={1}
          openItemDialogRef={openItemDialogRef}
        />
      );
    };
    const { rerender } = render(getForm("phone"));

    const newItem = await openNewItemDialog(user);

    await user.type(
      within(newItem).getByRole("textbox", { name: "Name" }),
      "Before",
    );
    rerender(getForm("desktop"));
    await user.type(
      within(await screen.findByRole("dialog", { name: "New item" })).getByRole(
        "textbox",
        { name: "Name" },
      ),
      " and after",
    );
    await saveItemDialog(user);

    expect(getItem(2)).toHaveTextContent("Before and after");
  });

  it("still asks for the names of columns added on a later item", async () => {
    const user = userEvent.setup();
    const openItemDialogRef = { current: null };
    const getForm = (layout: string) => {
      return (
        <InvoiceItemsTestHarness
          key={layout}
          itemCount={2}
          itemOverrides={{ typeOfGTU: "" }}
          openItemDialogRef={openItemDialogRef}
        />
      );
    };
    const { rerender } = render(getForm("phone"));

    await openItemDialog({ user, itemNumber: 2 });
    await user.click(getCustomColumnPill());

    // too long to save, so it has to stay editable
    const longName = "N".repeat(31);

    await user.type(
      screen.getByRole("textbox", { name: "Column name" }),
      longName,
    );
    await user.click(getAddAnotherColumnPill(1)!);
    await user.type(
      within(screen.getByTestId("itemCustomColumn1-1")).getByRole("textbox", {
        name: "Column name",
      }),
      "SKU",
    );
    rerender(getForm("desktop"));

    const [firstName, secondName] = await screen.findAllByRole("textbox", {
      name: "Column name",
    });

    expect(firstName).toHaveValue(longName);
    expect(secondName).toHaveValue("SKU");
  });

  it("moves focus to Add when the item no longer has an Edit button", async () => {
    const user = userEvent.setup();
    const openItemDialogRef = { current: null };
    const getForm = (layout: string) => {
      return (
        <InvoiceItemsTestHarness
          key={layout}
          itemCount={1}
          openItemDialogRef={openItemDialogRef}
        />
      );
    };

    screenSize.isPhone = true;

    const { rerender } = render(getForm("phone"));

    await openItemDialog({ user, itemNumber: 1 });
    screenSize.isPhone = false;
    rerender(getForm("desktop"));

    const dialog = await screen.findByRole("dialog", { name: "Edit item 1" });

    // the in-place fields wait, so the dialog's labels and ids stay the only ones
    expect(document.querySelectorAll("#itemName0")).toHaveLength(1);

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await vi.waitFor(() => {
      expect(getAddInvoiceItemButton()).toHaveFocus();
    });
    expect(document.querySelectorAll("#itemName0")).toHaveLength(1);
  });
});

describe("InvoiceItems dialog while it fades out", () => {
  const closingStyle = document.createElement("style");

  closingStyle.textContent =
    '[role="dialog"][data-state="closed"] { animation-name: fade-out; }';

  afterEach(() => {
    closingStyle.remove();
    cleanup();
  });

  it("adds a new item once when Add item is pressed twice", async () => {
    const user = userEvent.setup();

    document.head.append(closingStyle);
    renderInvoiceItems({ itemCount: 1 });

    const dialog = await openNewItemDialog(user);
    const addButton = within(dialog).getByRole("button", { name: "Add item" });

    await user.click(addButton);
    // still on screen until its closing animation ends
    expect(addButton).toBeInTheDocument();
    fireEvent.click(addButton);

    // the closing dialog still hides the cards from assistive technology
    expect(
      screen.getAllByRole("group", { name: /^Item \d+$/, hidden: true }),
    ).toHaveLength(2);
  });
});

describe("InvoiceItems dialog in Safari before 15.4", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  it("opens, copies and saves without structuredClone", async () => {
    vi.stubGlobal("structuredClone", undefined);

    const user = userEvent.setup();

    renderInvoiceItems({ itemCount: 2 });
    await user.click(
      screen.getByRole("button", { name: "Duplicate Invoice Item 1" }),
    );
    await user.click(await screen.findByRole("button", { name: "Add item" }));

    await vi.waitFor(() => {
      expect(getItems()).toHaveLength(3);
    });
  });
});

describe("InvoiceItems after an item is saved", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("scrolls to a new item, and not after an edit", async () => {
    const user = userEvent.setup();
    const scrollTo = vi
      .spyOn(Element.prototype, "scrollTo")
      .mockReturnValue(undefined);

    renderInvoiceItems({ itemCount: 2 });

    await openItemDialog({ user, itemNumber: 1 });
    await saveItemDialog(user);
    expect(scrollTo).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Duplicate Invoice Item 1" }),
    );
    await user.click(screen.getByRole("button", { name: "Add item" }));

    await vi.waitFor(() => {
      expect(scrollTo).toHaveBeenCalledOnce();
    });
  });
});
