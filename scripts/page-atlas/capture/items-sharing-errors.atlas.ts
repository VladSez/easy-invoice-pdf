import type { Locator, Page } from "@playwright/test";

import { PDF_DATA_LOCAL_STORAGE_KEY } from "@/app/schema";

import {
  openItemFields,
  openNewItemFields,
  saveItemFields,
} from "../../../e2e/utils/invoice-item-form";
import { ABOUT_LOCALES, type StateId } from "../atlas-model";
import { type Atlas, expect, getToasts, test } from "./atlas-test";

test("items and discounts", async ({ page, atlas }) => {
  await atlas.openEditor();

  const section = page.getByTestId("invoice-items-section");

  await atlas.snap("editor/items", { scrollTo: section });

  // on a phone a single item is always a card
  if (!atlas.isPhone) {
    await section
      .getByRole("button", { name: "Collapse Invoice Item 1" })
      .click();
    await atlas.snap("editor/item-collapsed", { scrollTo: section });
    await section
      .getByRole("button", { name: "Expand Invoice Item 1" })
      .click();
  }

  const newItem = await openNewItemFields(page);

  await newItem.getByRole("textbox", { name: "Name" }).fill("Design review");
  await newItem.getByRole("spinbutton", { name: "Unit price" }).fill("95");
  await atlas.snap("editor/item-new-dialog");

  await atlas.editAndWait(async () => {
    await saveItemFields(page);
  });

  const secondItem = section.getByRole("group", {
    name: "Item 2",
    exact: true,
  });

  await expect(secondItem).toBeVisible();
  await atlas.snap("editor/items-two", { scrollTo: secondItem });

  const editedItem = await openItemFields({ page, itemNumber: 2 });

  await atlas.snap("editor/item-edit-dialog");

  await editedItem.getByRole("spinbutton", { name: "Unit price" }).fill("120");
  await editedItem.getByRole("button", { name: "Cancel" }).click();

  const discardAlert = page.getByRole("alertdialog");

  await expect(discardAlert).toBeVisible();
  await atlas.snap("editor/item-discard");

  await discardAlert.getByRole("button", { name: "Discard" }).click();
  await expect(editedItem).toBeHidden();

  await section
    .getByRole("button", { name: "Duplicate Invoice Item 2" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Duplicate item 2" }),
  ).toBeVisible();
  await atlas.snap("editor/item-duplicate-dialog");
  await atlas.editAndWait(async () => {
    await saveItemFields(page);
  });
  await atlas.snap("editor/item-duplicated", {
    scrollTo: section.getByRole("group", { name: "Item 3", exact: true }),
  });

  // back to two items, for the delete below
  await section.getByRole("button", { name: "Delete Invoice Item 3" }).click();
  await page.getByRole("button", { name: "Delete Item 3" }).click();

  await section.getByRole("button", { name: "Delete Invoice Item 2" }).click();

  const alert = page.getByRole("alertdialog", { name: "Delete Item 2?" });

  await expect(alert).toBeVisible();
  await atlas.snap("item-delete/confirm");

  await atlas.editAndWait(async () => {
    await alert.getByRole("button", { name: "Delete Item 2" }).click();
  });
  await expect(
    page.getByText("Invoice item removed successfully"),
  ).toBeVisible();
  await atlas.snap("editor/item-deleted");

  const item = await openItemFields({ page });

  await item.getByRole("button", { name: "Add discount" }).click();

  const editItem = getItemEditor({ page, atlas });
  const discountValue = item.getByRole("spinbutton", {
    name: "Discount value",
    exact: true,
  });

  await editItem(async () => {
    await discountValue.fill("10");
    await item
      .getByRole("textbox", { name: "Label in PDF (optional)", exact: true })
      .fill("Returning client");
  });
  await atlas.snap("editor/item-discount", { scrollTo: discountValue });

  await discountValue.fill("150");
  await expect(
    item.getByText("Discount must be between 0 and 100%"),
  ).toBeVisible();
  await atlas.snap("editor/item-discount-error", { scrollTo: discountValue });
});

test("rename the gross amount column", async ({ page, atlas }) => {
  await atlas.openEditor();

  const item = await openItemFields({ page });
  const pencil = item.getByTestId("grossPdfLabelButton");

  await pencil.scrollIntoViewIfNeeded();
  await pencil.click();

  const menu = page.getByTestId("grossPdfLabelMenu");

  await expect(menu).toBeVisible();
  await atlas.snap("editor/gross-heading-menu");

  await atlas.editAndWait(async () => {
    await menu.getByRole("button", { name: "Amount incl. VAT" }).click();
    await menu.getByRole("button", { name: "Done" }).click();
    await expect(menu).toBeHidden();
    // on a phone the PDF has the new name only once the item is saved
    await saveItemFields(page);
  });
  await openItemFields({ page });
  await expect(pencil).toHaveAccessibleName(
    "Rename the 'Amount incl. VAT' column in the PDF",
  );
  await atlas.snap("editor/gross-heading-renamed", { scrollTo: pencil });
});

test("rename the name, net and tax amount columns", async ({ page, atlas }) => {
  await atlas.openEditor();

  const item = await openItemFields({ page });

  for (const column of ["name", "net", "vat"] as const) {
    const pencil = item.getByTestId(`${column}PdfLabelButton`);

    await pencil.scrollIntoViewIfNeeded();
    await pencil.click();

    const menu = page.getByTestId(`${column}PdfLabelMenu`);

    await expect(menu).toBeVisible();
    await atlas.snap(`editor/${column}-heading-menu`);

    await menu.getByRole("button", { name: "Done" }).click();
    await expect(menu).toBeHidden();
  }
});

test("rename the number column and summary table", async ({ page, atlas }) => {
  await atlas.openEditor();

  const row = page.getByRole("region", { name: "Show in PDF" });
  const edit = row.getByRole("button", { name: "Edit", exact: true });

  await edit.scrollIntoViewIfNeeded();
  await edit.click();

  const dialog = page.getByRole("dialog", {
    name: "Number column and VAT summary table",
  });

  await expect(dialog).toBeVisible();
  await atlas.snap("editor/pdf-options-dialog");

  await atlas.editAndWait(async () => {
    await dialog.getByTestId("itemNumberPdfLabelButton").click();
    await page
      .getByTestId("itemNumberPdfLabelMenu")
      .getByRole("button", { name: "#", exact: true })
      .click();
    await page.keyboard.press("Escape");
    await dialog.getByTestId("vatSummaryTotalPdfLabelButton").click();
    await page
      .getByTestId("vatSummaryTotalPdfLabelMenu")
      .getByRole("button", { name: "Sum", exact: true })
      .click();
    await page.keyboard.press("Escape");
    await dialog.getByRole("button", { name: "Done" }).click();
  });
  await expect(dialog).toBeHidden();
  await atlas.snap("editor/pdf-options-renamed", { scrollTo: edit });
});

test("rename the tax label", async ({ page, atlas }) => {
  await atlas.openEditor();

  const item = await openItemFields({ page });
  const pencil = item.getByTestId("itemTaxLabelPdfLabelButton");

  await pencil.click();

  const menu = page.getByTestId("itemTaxLabelPdfLabelMenu");

  await getItemEditor({ page, atlas })(async () => {
    await menu.getByRole("button", { name: "GST", exact: true }).click();
    await menu.getByRole("button", { name: "Done" }).click();
  });
  await expect(menu).toBeHidden();
  await expect(pencil).toHaveText("GST rate");
  await atlas.snap("editor/tax-label-custom", { scrollTo: pencil });
});

test("custom column", async ({ page, atlas }) => {
  await atlas.openEditor();

  const editItem = getItemEditor({ page, atlas });
  const firstItem = await openItemFields({ page });

  await editItem(async () => {
    await firstItem.getByTestId("addItemCustomColumn0").click();
    await firstItem.locator("#itemCustomColumnName0").fill("Project code");
    await firstItem.locator("#itemTypeOfGTU0").fill("ACME-24");
  });

  const firstCard = firstItem.getByTestId("itemCustomColumn0");

  await expect(firstCard).toBeVisible();
  await atlas.snap("editor/custom-column", { scrollTo: firstCard });

  await saveItemFields(page);

  const secondItem = await openNewItemFields(page);

  await editItem(async () => {
    // item 2's pill is named after the column
    await secondItem.getByTestId("addItemCustomColumn1").click();
    await secondItem.locator("#itemTypeOfGTU1").fill("ACME-OPS");
  });

  const secondCard = secondItem.getByTestId("itemCustomColumn1");

  await expect(secondCard).toBeVisible();
  await atlas.snap("editor/custom-column-second", { scrollTo: secondCard });
  await atlas.editAndWait(async () => {
    await saveItemFields(page);
  });

  await page.getByRole("combobox", { name: "Template" }).selectOption("stripe");
  await page.waitForURL(/\/stripe-template/);
  await atlas.waitForPdf();
  await openItemFields({ page });
  await atlas.snap("stripe/custom-column", {
    scrollTo: page.getByTestId("itemCustomColumn0"),
  });
});

test("several custom columns", async ({ page, atlas }) => {
  await atlas.openEditor();

  const editItem = getItemEditor({ page, atlas });
  const item = await openItemFields({ page });

  await editItem(async () => {
    await item.getByTestId("addItemCustomColumn0").click();
    await item.locator("#itemCustomColumnName0").fill("Project code");
    await item.locator("#itemTypeOfGTU0").fill("ACME-2024-PLATFORM");
  });

  // once every column has a name, "+ Custom column" adds another, asking for its name
  await item.getByTestId("addAnotherItemCustomColumn0").click();

  const secondCard = item.getByTestId("itemCustomColumn0-1");

  await expect(secondCard.locator("#itemCustomColumnName0-1")).toBeFocused();
  await atlas.snap("editor/custom-column-another", { scrollTo: secondCard });

  await editItem(async () => {
    await item.locator("#itemCustomColumnName0-1").fill("SKU");
    await item.locator("#itemCustomColumnValue0-1").fill("SKU-88123456789");
    await item.getByTestId("addAnotherItemCustomColumn0").click();
    await item.locator("#itemCustomColumnName0-2").fill("PO line");
    await item
      .locator("#itemCustomColumnValue0-2")
      .fill("Purchase order line 42");
  });

  const thirdCard = item.getByTestId("itemCustomColumn0-2");

  // three is the most an invoice takes, so the pill that adds another is gone
  await expect(item.getByTestId("addAnotherItemCustomColumn0")).toBeHidden();
  await atlas.snap("editor/custom-columns-three", { scrollTo: thirdCard });

  const firstName = item.locator("#itemCustomColumnName0");

  await firstName.fill("Rechtsschutzversicherungsgesellschaften");
  await expect(
    item.getByText("Column name must not exceed 30 characters"),
  ).toBeVisible();
  await atlas.snap("editor/custom-column-name-too-long", {
    scrollTo: firstName,
  });

  await atlas.editAndWait(async () => {
    await firstName.fill("Project code");
    await saveItemFields(page);
  });

  await page.getByRole("combobox", { name: "Template" }).selectOption("stripe");
  await page.waitForURL(/\/stripe-template/);
  await atlas.waitForPdf();
  await openItemFields({ page });
  await atlas.snap("stripe/custom-columns-three", {
    scrollTo: page.getByTestId("itemCustomColumn0-2"),
  });
});

test("below the items", async ({ page, atlas }) => {
  await atlas.openEditor();

  const closing = page.getByTestId("final-section");

  await atlas.snap("editor/closing", {
    scrollTo: closing.getByRole("region", { name: "Signatures" }),
  });

  await atlas.editAndWait(async () => {
    await closing.getByTestId("addClosingPart-qr").click();
    await closing
      .getByRole("textbox", { name: "QR code link or text" })
      .fill("https://pay.example.com/invoice/1-2026");
  });

  const qrCard = closing.getByRole("region", { name: "QR code" });

  await expect(qrCard).toBeVisible();
  await atlas.snap("editor/closing-qr", { scrollTo: qrCard });

  const pad = closing.getByTestId("personAuthorizedToIssueSignature");

  await atlas.editAndWait(async () => {
    await drawSignature({ page, pad });
  });
  await expect(
    closing.getByRole("button", { name: "Clear Issued by signature" }),
  ).toBeVisible();
  await atlas.snap("editor/signature-drawn", { scrollTo: pad });
});

test.describe("share a link", () => {
  test.beforeEach(async ({ page, atlas }) => {
    if (atlas.isPhone) {
      // phones hand the link to the share sheet, which a headless browser does not have
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "share", {
          value: () => Promise.resolve(),
          configurable: true,
        });
      });
    }
  });

  test("copy, open and edit a shared invoice", async ({ page, atlas }) => {
    await atlas.openEditor();

    await page.getByRole("button", { name: "Get link" }).first().click();
    await page.waitForURL(/\?data=/);
    await expect(
      getToasts(page).getByText(
        /Invoice link generated and copied to clipboard!|Your invoice link is ready/,
      ),
    ).toBeVisible();
    await atlas.snap("editor/link-copied");

    await page.goto(page.url());
    await atlas.waitForPdf();
    await expect(page.getByTestId("shared-invoice-badge")).toBeVisible();
    await atlas.snap("editor/shared");

    const sellerSection = page.getByTestId("seller-information-section");

    await atlas.editAndWait(async () => {
      await sellerSection
        .getByRole("textbox", { name: "Name" })
        .fill("Northwind Design Studio");
    });
    await expect(
      getToasts(page).getByText("Invoice Updated", { exact: true }),
    ).toBeVisible();
    await atlas.snap("editor/shared-edited");
  });

  test("sharing blocked by a logo", async ({ page, atlas }) => {
    await atlas.openEditor();
    await atlas.editAndWait(async () => {
      await page
        .locator("#logoUpload")
        .setInputFiles(`${__dirname}/../../../e2e/fixtures/app-logo.png`);
    });
    await expect(page.getByText("Logo uploaded successfully!")).toBeVisible();

    await page.getByRole("button", { name: "Get link" }).first().click();
    await expect(
      getToasts(page).getByText("Unable to Share Invoice").first(),
    ).toBeVisible();
    await atlas.snap("editor/share-blocked-logo");
  });

  test("sharing blocked by a drawn signature", async ({ page, atlas }) => {
    await atlas.openEditor();

    const pad = page.getByTestId("personAuthorizedToIssueSignature");

    await atlas.editAndWait(async () => {
      await drawSignature({ page, pad });
    });

    await page.getByRole("button", { name: "Get link" }).first().click();
    await expect(
      getToasts(page)
        .getByText(/drawn signatures cannot be shared/)
        .first(),
    ).toBeVisible();
    await atlas.snap("editor/share-blocked-signature");
  });

  test("invoice too large to share", async ({ page, atlas }) => {
    await atlas.openEditor();
    // the invoice reaches localStorage only after the first edit
    await atlas.editAndWait(async () => {
      await page
        .getByTestId("final-section")
        .getByRole("textbox", { name: "Notes", exact: true })
        .fill("Thank you for your business.");
    });

    await page.evaluate((key) => {
      const invoice = JSON.parse(localStorage.getItem(key) ?? "{}") as {
        items: Record<string, unknown>[];
      };
      const [firstItem] = invoice.items;

      // lz-string compresses repeated text away, so every name needs its own characters
      let seed = 42;
      const nextChar = () => {
        seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;

        return "abcdefghijklmnopqrstuvwxyz0123456789 "[seed % 37];
      };

      invoice.items = Array.from({ length: 24 }, (_, index) => {
        return {
          ...firstItem,
          name: `Item ${index + 1} ${Array.from({ length: 220 }, nextChar).join("")}`,
        };
      });
      localStorage.setItem(key, JSON.stringify(invoice));
    }, PDF_DATA_LOCAL_STORAGE_KEY);
    await page.reload();
    await atlas.waitForPdf();

    await page.getByRole("button", { name: "Get link" }).first().click();
    await expect(
      page.getByText("Invoice data is too large to share via URL"),
    ).toBeVisible();
    await atlas.snap("editor/share-too-large");
  });
});

test("corrupted share link", async ({ page, atlas }) => {
  const corruptToast = getToasts(page).getByText(
    "The shared invoice URL appears to be incorrect",
  );

  await atlas.openEditor({ path: "/?data=invalid-data-string" });
  await expect(corruptToast).toBeVisible();
  await atlas.snap("editor/corrupt-link");

  await atlas.editAndWait(async () => {
    await page
      .getByTestId("seller-information-section")
      .getByRole("textbox", { name: "Name" })
      .fill("Northwind Design Studio");
  });
  await expect(
    getToasts(page).getByText("Corrupted URL Cleared"),
  ).toBeVisible();
  await atlas.snap("editor/corrupt-link-cleared");
});

test("saved invoice unreadable", async ({ page, atlas }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ items: "not an array" }));
  }, PDF_DATA_LOCAL_STORAGE_KEY);
  await atlas.openEditor();
  await expect(
    getToasts(page).getByText(/Your saved invoice couldn.t be loaded/),
  ).toBeVisible();
  await atlas.snap("editor/saved-invoice-unreadable");
});

test("pdf generation error", async ({ page, atlas }) => {
  await page.route("**/*.ttf", (route) => {
    return route.abort();
  });
  await atlas.openEditor({ shouldWaitForPdf: false });
  await expect(
    getToasts(page).getByText("Error Generating PDF Document"),
  ).toBeVisible();
  await atlas.snap("editor/pdf-error");
});

test.describe("about page", () => {
  for (const locale of Object.keys(ABOUT_LOCALES)) {
    test(`/${locale}/about`, async ({ page, atlas }) => {
      await page.goto(`/${locale}/about`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await atlas.snap(`about/${locale}` as StateId);
    });
  }

  test("language switch and menu", async ({ page, atlas }) => {
    await page.goto("/en/about", { waitUntil: "domcontentloaded" });

    if (atlas.isPhone) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(
        page.getByRole("dialog", { name: "Mobile Menu" }),
      ).toBeVisible();
      await atlas.snap("about/mobile-menu");

      return;
    }

    // the header hydrates after the first paint, so keep clicking until the menu opens
    await expect(async () => {
      await page
        .getByRole("button", { name: "Switch language", exact: true })
        .click();
      await expect(
        page.getByRole("menuitem", { name: "Français" }),
      ).toBeVisible({ timeout: 2000 });
    }).toPass();
    await atlas.snap("about/language-menu");
  });
});

/** Signs the pad with a few loops, the way a mouse would. */
async function drawSignature({ page, pad }: DrawSignatureArgs) {
  await pad.scrollIntoViewIfNeeded();

  const box = await pad.boundingBox();

  if (!box) throw new Error("the signature pad is not on screen");

  const startX = box.x + box.width * 0.2;
  const midY = box.y + box.height * 0.55;

  await page.mouse.move(startX, midY);
  await page.mouse.down();

  for (let step = 1; step <= 60; step++) {
    const progress = step / 60;

    await page.mouse.move(
      startX +
        box.width * 0.6 * progress +
        8 * Math.sin(progress * Math.PI * 8),
      midY - box.height * 0.25 * Math.sin(progress * Math.PI * 4),
    );
  }

  await page.mouse.up();

  // the pad sends the signature to the form once the signer pauses, shortly after the
  // last stroke; wait that out so the PDF the caller waits for has the signature in it
  await page.waitForTimeout(SIGNATURE_IDLE_SAVE_WAIT_MS);
}

/** A little over the pad's IDLE_SAVE_DELAY_MS. */
const SIGNATURE_IDLE_SAVE_WAIT_MS = 700;

interface DrawSignatureArgs {
  page: Page;
  /** The signature pad's canvas. */
  pad: Locator;
}

test("rename the total and due date labels", async ({ page, atlas }) => {
  await atlas.openEditor();

  for (const [target, state] of [
    ["amountDue", "editor/total-label-menu"],
    ["dueDate", "editor/due-date-label-menu"],
  ] as const) {
    const pencil = page.getByTestId(`${target}PdfLabelButton`);

    await pencil.scrollIntoViewIfNeeded();
    await pencil.click();

    const menu = page.getByTestId(`${target}PdfLabelMenu`);

    await expect(menu).toBeVisible();
    await atlas.snap(state);

    await menu.getByRole("button", { name: "Done" }).click();
    await expect(menu).toBeHidden();
  }
});

test("rename the seller and buyer headings", async ({ page, atlas }) => {
  await atlas.openEditor();

  for (const party of ["seller", "buyer"] as const) {
    const pencil = page.getByTestId(`${party}PdfLabelButton`);

    await pencil.scrollIntoViewIfNeeded();
    await pencil.click();

    const menu = page.getByTestId(`${party}PdfLabelMenu`);

    await expect(menu).toBeVisible();
    await atlas.snap(`editor/${party}-heading-menu`);

    await menu.getByRole("button", { name: "Done" }).click();
    await expect(menu).toBeHidden();
  }
});

test("rename the seller and buyer email labels", async ({ page, atlas }) => {
  await atlas.openEditor();

  for (const party of ["seller", "buyer"] as const) {
    const pencil = page.getByTestId(`${party}EmailPdfLabelButton`);

    await pencil.scrollIntoViewIfNeeded();
    await pencil.click();

    const menu = page.getByTestId(`${party}EmailPdfLabelMenu`);

    await expect(menu).toBeVisible();
    await atlas.snap(`editor/${party}-email-label-menu`);

    await menu.getByRole("button", { name: "Done" }).click();
    await expect(menu).toBeHidden();
  }
});

test("rename the Stripe invoice number and Amount labels", async ({
  page,
  atlas,
}) => {
  await atlas.openEditor({ path: "/stripe-template" });

  for (const [target, state] of [
    ["invoiceNumber", "stripe/invoice-number-label-menu"],
    ["stripeAmount", "stripe/amount-heading-menu"],
  ] as const) {
    const pencil = page.getByTestId(`${target}PdfLabelButton`);

    await pencil.scrollIntoViewIfNeeded();
    await pencil.click();

    const menu = page.getByTestId(`${target}PdfLabelMenu`);

    await expect(menu).toBeVisible();
    await atlas.snap(state);

    await menu.getByRole("button", { name: "Done" }).click();
    await expect(menu).toBeHidden();
  }
});

interface GetItemEditorArgs {
  page: Page;
  atlas: Atlas;
}

/**
 * Runs edits to an item's fields. In the dialog they are a draft: the PDF doesn't change
 * until it's saved, and the page behind, with the link `editAndWait` looks for, is hidden
 * from role queries.
 */
function getItemEditor({ page, atlas }: GetItemEditorArgs) {
  return async (edit: () => Promise<void>) => {
    if (await page.getByTestId("invoice-item-dialog").isVisible()) {
      await edit();
    } else {
      await atlas.editAndWait(edit);
    }
  };
}
