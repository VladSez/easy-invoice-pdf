import type { Page } from "@playwright/test";

import { type InvoiceData, PDF_DATA_LOCAL_STORAGE_KEY } from "@/app/schema";

// IMPORTANT: we use custom extended test fixture that provides a temporary download directory for each test
import { test, expect } from "./utils/extended-playwright-test";
import { expectPdfScreenshot } from "./utils/pdf-download";

test.describe("Rename labels in the PDF", () => {
  test.beforeEach(async ({ page }) => {
    // we set the system time to a fixed date, so that the invoice number and other dates are consistent across tests
    await page.clock.setSystemTime(new Date("2025-12-17T00:00:00Z"));

    await page.goto("/");
    await expect(page).toHaveURL("/");
  });

  test("keeps renamed labels through a reload and a share link, and prints them in the PDF @desktop-only", async ({
    page,
    context,
    browserName,
    downloadDir,
  }) => {
    // the gross amount column, from a suggestion
    await page
      .getByRole("button", {
        name: "Rename the 'Gross amount' column in the PDF",
      })
      .click();
    const grossMenu = getOpenMenu({ page, fieldName: "Heading in the PDF" });
    await grossMenu.getByRole("button", { name: "Amount incl. VAT" }).click();
    await grossMenu.getByRole("button", { name: "Done" }).click();
    await expect(grossMenu).toBeHidden();

    // the total, typed by hand in Edit rows
    await page.getByRole("button", { name: "Edit rows" }).click();
    const rowsDialog = page.getByRole("dialog", { name: "Totals rows" });
    await rowsDialog
      .getByRole("button", { name: "Rename the 'To pay' label in the PDF" })
      .click();
    const totalMenu = getOpenMenu({ page, fieldName: "Label in the PDF" });
    await totalMenu
      .getByRole("textbox", { name: "Label in the PDF" })
      .fill("Amount payable");
    await totalMenu.getByRole("button", { name: "Done" }).click();
    await expect(totalMenu).toBeHidden();
    await rowsDialog.getByRole("button", { name: "Done" }).click();
    await expect(rowsDialog).toBeHidden();

    await expectRenamedLabels(page);

    // the form saves after a short debounce, so wait for both labels to land
    await expect
      .poll(() => {
        return getStoredInvoice(page);
      })
      .toMatchObject({
        grossAmountColumnLabel: "Amount incl. VAT",
        amountDueLabel: "Amount payable",
      });

    // saved in the browser
    await page.reload();
    await expectRenamedLabels(page);

    // carried by a share link
    await page.getByRole("button", { name: "Get link" }).click();
    await page.waitForURL((url) => {
      return url.searchParams.has("data");
    });

    const sharedPage = await context.newPage();
    await sharedPage.clock.setSystemTime(new Date("2025-12-17T00:00:00Z"));
    await sharedPage.goto(page.url());
    await expectRenamedLabels(sharedPage);

    // the shared invoice prints both labels: "Amount incl. VAT" over the items table's
    // gross column and the VAT summary's, and "Amount payable" in place of "To pay"
    await expectPdfScreenshot(sharedPage, {
      downloadDir,
      browserName,
      name: "renamed-labels-default-template.png",
      notes: "Renamed gross column and total label",
    });
  });

  test("saves the issue date and signature captions from their own chips @desktop-only", async ({
    page,
  }) => {
    // the issue date, from a suggestion
    await page
      .getByRole("button", {
        name: "Rename the 'Date of issue' label in the PDF",
      })
      .click();
    const dateMenu = getOpenMenu({ page, fieldName: "Label in the PDF" });
    await dateMenu.getByRole("button", { name: "Invoice date" }).click();
    await dateMenu.getByRole("button", { name: "Done" }).click();
    await expect(dateMenu).toBeHidden();

    // the "received by" caption, typed by hand
    await page
      .getByRole("button", {
        name: "Rename the 'Received by' label in the PDF",
      })
      .click();
    const receiverMenu = getOpenMenu({ page, fieldName: "Label in the PDF" });
    await receiverMenu
      .getByRole("textbox", { name: "Label in the PDF" })
      .fill("Customer signature");
    await receiverMenu.getByRole("button", { name: "Done" }).click();
    await expect(receiverMenu).toBeHidden();

    await expect(
      page.getByRole("button", {
        name: "Rename the 'Invoice date' label in the PDF",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Rename the 'Customer signature' label in the PDF",
      }),
    ).toBeVisible();
    // the other signer's chip is untouched
    await expect(
      page.getByRole("button", {
        name: "Rename the 'Issued by' label in the PDF",
      }),
    ).toBeVisible();

    // each chip writes its own field, and only that one
    await expect
      .poll(() => {
        return getStoredInvoice(page);
      })
      .toMatchObject({
        dateOfIssueLabel: "Invoice date",
        personAuthorizedToReceiveLabel: "Customer signature",
        personAuthorizedToIssueLabel: "",
      });
  });
});

/** The open rename menu, found by its text field's label. */
function getOpenMenu({ page, fieldName }: GetOpenMenuArgs) {
  return page.getByRole("dialog").filter({
    has: page.getByRole("textbox", { name: fieldName }),
  });
}

/** Both renamed labels show in the form. */
async function expectRenamedLabels(page: Page) {
  await expect(
    page.getByRole("button", {
      name: "Rename the 'Amount incl. VAT' column in the PDF",
    }),
  ).toBeVisible();

  // the card always says "Total"; Edit rows names it as the PDF does
  await page.getByRole("button", { name: "Edit rows" }).click();
  const rowsDialog = page.getByRole("dialog", { name: "Totals rows" });

  await expect(
    rowsDialog.getByRole("button", {
      name: "Rename the 'Amount payable' label in the PDF",
    }),
  ).toBeVisible();
  await rowsDialog.getByRole("button", { name: "Done" }).click();
  await expect(rowsDialog).toBeHidden();
}

/** The invoice as the form last saved it. */
async function getStoredInvoice(page: Page) {
  const storedData = await page.evaluate((key) => {
    return localStorage.getItem(key);
  }, PDF_DATA_LOCAL_STORAGE_KEY);

  return storedData ? (JSON.parse(storedData) as InvoiceData) : null;
}

interface GetOpenMenuArgs {
  /** The page the menu is open on. */
  page: Page;
  /** The label of the menu's text field: "Heading in the PDF" or "Label in the PDF". */
  fieldName: string;
}
