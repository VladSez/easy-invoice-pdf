import { expect, type Locator, type Page } from "@playwright/test";

/** Tailwind's `md` breakpoint: narrower than this, every item is a card. */
const PHONE_MAX_WIDTH_PX = 767;

interface OpenItemFieldsArgs {
  page: Page;
  /** The item's number as the form shows it, from 1. */
  itemNumber?: number;
}

/**
 * Brings up an existing item's fields and returns the element they're in. A single item on
 * desktop has them in the form, behind its card's Expand button while it's collapsed; any
 * other item is a card that opens them in a dialog, so follow the edits with
 * {@link saveItemFields}, which works for both.
 */
export async function openItemFields({
  page,
  itemNumber = 1,
}: OpenItemFieldsArgs): Promise<Locator> {
  const section = page.getByTestId("invoice-items-section");
  const openButton = section.getByRole("button", {
    name: new RegExp(`^(Edit|Expand) Invoice Item ${itemNumber}$`),
  });
  const inlineName = section.locator(`#itemName${itemNumber - 1}`);
  const isPhone =
    (page.viewportSize()?.width ?? Infinity) <= PHONE_MAX_WIDTH_PX;

  await expect(isPhone ? openButton : openButton.or(inlineName)).toBeVisible();

  if (await inlineName.isVisible()) {
    return section;
  }

  await openButton.click();

  const dialog = page.getByRole("dialog", {
    name: `Edit item ${itemNumber}`,
    exact: true,
  });

  // a single item collapsed to a card on desktop opens in the form, not in a dialog
  await expect(dialog.or(inlineName)).toBeVisible();

  return (await inlineName.isVisible()) ? section : dialog;
}

/** Opens the dialog for a new item; {@link saveItemFields} adds it to the invoice. */
export async function openNewItemFields(page: Page): Promise<Locator> {
  await page
    .getByTestId("invoice-items-section")
    .getByRole("button", { name: "Add invoice item" })
    .click();

  return await getItemDialog({ page, title: "New item" });
}

/** Saves the open item dialog. Does nothing when the item is edited in the form itself. */
export async function saveItemFields(page: Page) {
  const dialog = page.getByTestId("invoice-item-dialog");

  if (!(await dialog.isVisible())) {
    return;
  }

  await dialog.getByRole("button", { name: /^(Save|Add item)$/ }).click();
  await expect(dialog).toBeHidden();
}

interface RenameTaxLabelArgs {
  page: Page;
  /** What {@link openItemFields} returned for item 1, the item that names the columns. */
  itemFields: Locator;
  /** The new name, e.g. "Sales Tax". */
  label: string;
}

/** Renames "VAT" for the whole invoice, through the pill above item 1's tax rate. */
export async function renameTaxLabel({
  page,
  itemFields,
  label,
}: RenameTaxLabelArgs) {
  await itemFields.getByTestId("itemTaxLabelPdfLabelButton").click();

  const menu = page.getByTestId("itemTaxLabelPdfLabelMenu");

  await menu.getByRole("textbox").fill(label);
  await menu.getByRole("button", { name: "Done" }).click();
  await expect(menu).toBeHidden();
}

interface GetItemDialogArgs {
  page: Page;
  title: string;
}

async function getItemDialog({ page, title }: GetItemDialogArgs) {
  const dialog = page.getByRole("dialog", { name: title, exact: true });

  await expect(dialog).toBeVisible();

  return dialog;
}
