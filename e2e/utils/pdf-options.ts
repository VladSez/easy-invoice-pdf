import type { Locator, Page } from "@playwright/test";

/** The "Show in PDF" row under Add invoice item, on the default template only. */
export function getPdfOptionsRow(page: Page): Locator {
  return page.getByRole("region", { name: "Show in PDF" });
}

/** Opens the row's Edit dialog, which holds the number column and VAT summary switches. */
export async function openPdfOptions(page: Page): Promise<Locator> {
  await getPdfOptionsRow(page)
    .getByRole("button", { name: "Edit", exact: true })
    .click();

  return page.getByRole("dialog", {
    name: "Number column and VAT summary table",
  });
}
