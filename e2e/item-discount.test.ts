import type { Page } from "@playwright/test";

import { type InvoiceData, PDF_DATA_LOCAL_STORAGE_KEY } from "@/app/schema";

// IMPORTANT: we use custom extended test fixture that provides a temporary download directory for each test
import { test, expect } from "./utils/extended-playwright-test";
import {
  openItemFields,
  openNewItemFields,
  saveItemFields,
} from "./utils/invoice-item-form";
import { invoiceTotalText } from "./utils/invoice-total";
import {
  expectPdfScreenshot,
  waitForPdfRegeneration,
} from "./utils/pdf-download";

test.describe("Item discounts", () => {
  test.beforeEach(async ({ page }) => {
    // we set the system time to a fixed date, so that the invoice number and other dates are consistent across tests
    await page.clock.setSystemTime(new Date("2025-12-17T00:00:00Z"));

    await page.goto("/");
    await expect(page).toHaveURL("/");
  });

  test("applies percentage and fixed discounts before tax and saves them", async ({
    page,
  }) => {
    await fillDiscountedItems(page);

    // Item 1: 10,000.00 - 10% = 9,000.00, VAT 23% on it = 2,070.00
    const firstItem = await openItemFields({ page, itemNumber: 1 });
    await expect(firstItem.getByTestId("itemDiscountSummary0")).toHaveText(
      "Charitable donation 10%of 10,000.00 EUR subtotal−1,000.00 EUR",
    );
    await expect(firstItem.getByTestId(/^itemNetAmount\d+$/)).toContainText(
      "9,000.00",
    );
    await expect(firstItem.getByTestId(/^itemVatAmount\d+$/)).toContainText(
      "2,070.00",
    );
    await expect(firstItem.getByTestId(/^itemPreTaxAmount\d+$/)).toContainText(
      "11,070.00",
    );
    await saveItemFields(page);

    // Item 2: 4 x 1,250.00 = 5,000.00, minus a fixed 1,000.00 off the whole line = 4,000.00
    const secondItem = await openItemFields({ page, itemNumber: 2 });
    await expect(secondItem.getByTestId(/^itemNetAmount\d+$/)).toContainText(
      "4,000.00",
    );
    await expect(secondItem.getByTestId(/^itemVatAmount\d+$/)).toContainText(
      "400.00",
    );
    await saveItemFields(page);

    // 11,070.00 + 4,400.00
    await expect(
      page.getByTestId("final-section").getByTestId("total"),
    ).toHaveText(invoiceTotalText("15,470.00"));

    const storedData = (await page.evaluate((key) => {
      return localStorage.getItem(key);
    }, PDF_DATA_LOCAL_STORAGE_KEY)) as string;
    const parsedData = JSON.parse(storedData) as InvoiceData;

    expect(parsedData.items[0]).toMatchObject({
      discountType: "percentage",
      discountValue: 10,
      discountLabel: "Charitable donation",
      discountAmount: 1000,
      netAmount: 9000,
    });
    expect(parsedData.items[1]).toMatchObject({
      discountType: "amount",
      discountValue: 1000,
      discountAmount: 1000,
      netAmount: 4000,
    });
    expect(parsedData.total).toBe(15_470);

    // a percentage above 100 is rejected, and the item isn't saved with it
    const editedItem = await openItemFields({ page, itemNumber: 1 });
    const discountValueInput = editedItem.getByRole("spinbutton", {
      name: "Discount value",
      exact: true,
    });

    await discountValueInput.fill("150");
    await editedItem.getByRole("button", { name: "Save" }).click();

    await expect(
      editedItem.getByText("Discount must be between 0 and 100%"),
    ).toBeVisible();

    // removing the discount brings the item back to its full price
    await discountValueInput.fill("10");
    await editedItem.getByRole("button", { name: "Remove discount" }).click();

    await expect(editedItem.getByTestId(/^itemNetAmount\d+$/)).toContainText(
      "10,000.00",
    );
    await saveItemFields(page);

    // 10,000.00 + 23% = 12,300.00, next to item 2's 4,400.00
    await expect(
      page.getByTestId("final-section").getByTestId("total"),
    ).toHaveText(invoiceTotalText("16,700.00"));
  });

  test("deleting item 1 keeps the next item's discount and the PDF column choices", async ({
    page,
  }) => {
    const invoiceItemsSection = page.getByTestId("invoice-items-section");

    // item 1 carries the PDF column switches: turn one off
    const firstItem = await openItemFields({ page });
    const unitColumnSwitch = firstItem.getByRole("switch", {
      name: UNIT_COLUMN_SWITCH_NAME,
    });
    await unitColumnSwitch.click();
    await expect(unitColumnSwitch).not.toBeChecked();
    await saveItemFields(page);

    // a second item with a discount
    const secondItem = await openNewItemFields(page);
    await secondItem.getByRole("textbox", { name: "Name" }).fill("Hosting");
    await secondItem.getByTestId("addItemDiscount1").click();
    await secondItem
      .getByRole("spinbutton", { name: "Discount value", exact: true })
      .fill("10");
    await saveItemFields(page);

    await invoiceItemsSection
      .getByRole("button", { name: "Delete Invoice Item 1" })
      .click();
    await page.getByRole("button", { name: "Delete Item 1" }).click();

    await expect(
      invoiceItemsSection.getByRole("group", { name: /^Item \d+$/ }),
    ).toHaveCount(1);

    // the surviving item, now item 1, still has its discount
    const survivingItem = await openItemFields({ page });
    await expect(
      survivingItem.getByRole("textbox", { name: "Name", exact: true }),
    ).toHaveValue("Hosting");
    await expect(
      survivingItem.getByTestId("itemDiscount0").getByRole("spinbutton"),
    ).toHaveValue("10");

    // and the Unit column stays off, now on the new item 1
    await expect(
      survivingItem.getByRole("switch", { name: UNIT_COLUMN_SWITCH_NAME }),
    ).not.toBeChecked();
  });

  test("shows a discount column in the default template PDF @desktop-only", async ({
    page,
    browserName,
    downloadDir,
  }) => {
    await fillDiscountedItems(page);

    const { numPages } = await expectPdfScreenshot(page, {
      downloadDir,
      browserName,
      name: "item-discounts-default-template.png",
      notes: "Item discounts, default template",
    });

    // the extra column does not push the invoice onto a second page
    expect(numPages).toBe(1);
  });

  test("shows a discount row under each discounted item in the Stripe template PDF @desktop-only", async ({
    page,
    browserName,
    downloadDir,
  }) => {
    await page
      .getByTestId("general-information-section")
      .getByRole("combobox", { name: "Template" })
      .selectOption("stripe");

    await expect(page).toHaveURL("/stripe-template");

    await fillDiscountedItems(page);

    await expectPdfScreenshot(page, {
      downloadDir,
      browserName,
      name: "item-discounts-stripe-template.png",
      notes: "Item discounts, Stripe template",
    });
  });
});

/**
 * Two items: 10,000.00 at 23% VAT with a labelled 10% discount, and 4 x 1,250.00 at 10%
 * VAT with a fixed 1,000.00 discount and no label.
 */
async function fillDiscountedItems(page: Page) {
  const firstItem = await openItemFields({ page });

  await firstItem
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Frontend engineering");
  await firstItem
    .getByRole("spinbutton", { name: "Unit price", exact: true })
    .fill("10000");
  await firstItem
    .getByRole("textbox", { name: "VAT rate", exact: true })
    .fill("23");
  await firstItem.getByRole("button", { name: "Add discount" }).click();
  await firstItem
    .getByRole("spinbutton", { name: "Discount value", exact: true })
    .fill("10");
  await firstItem
    .getByRole("textbox", { name: "Label in PDF (optional)", exact: true })
    .fill("Charitable donation");
  await saveItemFields(page);

  const secondItem = await openNewItemFields(page);

  await secondItem
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Backend engineering");
  await secondItem
    .getByRole("spinbutton", { name: "Qty", exact: true })
    .fill("4");
  await secondItem
    .getByRole("spinbutton", { name: "Unit price", exact: true })
    .fill("1250");
  await secondItem
    .getByRole("textbox", { name: "VAT rate", exact: true })
    .fill("10");
  await secondItem.getByRole("button", { name: "Add discount" }).click();
  await secondItem.getByRole("radio", { name: "Fixed amount" }).click();
  await secondItem
    .getByRole("spinbutton", { name: "Discount value", exact: true })
    .fill("1000");

  // the invoice only gets the item once its dialog is saved
  await waitForPdfRegeneration(page, async () => {
    await saveItemFields(page);
  });
}

/** Item 1 holds the PDF column switches; this one hides the Unit column for every item. */
const UNIT_COLUMN_SWITCH_NAME = "Show the 'Unit' Column in the PDF for item 1";
