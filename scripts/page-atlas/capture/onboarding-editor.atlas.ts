import {
  openItemFields,
  saveItemFields,
} from "../../../e2e/utils/invoice-item-form";
import {
  atlasStorageState,
  expect,
  getDownloadPdfLink,
  getToasts,
  test,
} from "./atlas-test";

/*
 * Each state is screenshotted by exactly one test: the flows that pass through a state
 * a second time (back to the default editor, say) only walk past it.
 */

test.describe("how it works", () => {
  test("how it works dialog", async ({ page, atlas }) => {
    await atlas.openEditor();

    await page
      .getByTestId("header")
      .getByRole("button", { name: "How it works" })
      .click();
    await expect(
      page.getByTestId("how-it-works-videos-dialog-content"),
    ).toBeVisible();
    await atlas.snap("how-it-works/default");
  });
});

test("winter snow", async ({ page, atlas }) => {
  // every other state is captured with Reduced Motion on, which turns the decorations off
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.setSystemTime(new Date("2026-12-24T12:00:00Z"));
  await atlas.openEditor();

  await expect(page.getByTestId("snowfall")).toBeAttached();
  await atlas.snap("editor/snow");

  // the snowman stands on the desktop PDF preview
  if (!atlas.isPhone) {
    await page.getByRole("button", { name: "Snowman" }).click();
    await expect(page.getByTestId("snowman-sign")).toBeVisible();
    await atlas.snap("editor/snowman-sign");

    // it puts the sign away to cheer
    await page.locator("a[download]").click();
    await expect(page.getByTestId("snowman-move")).toBeVisible();
    await atlas.snap("editor/snowman-cheer", { isTransient: true });
  }

  await page.getByTestId("snow-toggle").click();
  // the melting takes about two seconds
  await atlas.snap("editor/snowman-melting", { isTransient: true });
  await expect(page.getByTestId("snowfall")).not.toBeAttached();
  await expect(page.getByTestId("snowman")).not.toBeAttached();
  await expect(page.getByTestId("title-frost")).toBeAttached();
  // away from the button, so its tooltip closes
  await page.mouse.move(0, 0);
  await expect(page.getByRole("tooltip")).toBeHidden();
  await atlas.snap("editor/snow-off");
});

test.describe("edit and download", () => {
  test.use({ storageState: atlasStorageState({ isSupportToastDue: true }) });

  test("loading, editing and the support toast", async ({ page, atlas }) => {
    await atlas.openEditor({ shouldWaitForPdf: false });

    await expect(
      page.getByText("Generating Document...").first(),
    ).toBeVisible();
    await atlas.snap("editor/loading", { isTransient: true });

    await atlas.waitForPdf();
    await atlas.snap("editor/default");

    const sellerSection = page.getByTestId("seller-information-section");

    await atlas.editAndWait(async () => {
      await sellerSection
        .getByRole("textbox", { name: "Name" })
        .fill("Northwind Design Studio");
    });
    await atlas.snap("editor/edited", { scrollTo: sellerSection });

    const download = page.waitForEvent("download");

    await getDownloadPdfLink(page).click();
    await download;

    await expect(page.getByTestId("download-pdf-toast")).toBeVisible({
      timeout: 10_000,
    });
    await atlas.snap("editor/cta-toast");

    await atlas.snap("editor/seo-content", {
      scrollTo: page.locator("#home-seo-content-heading"),
    });
    await atlas.snap("editor/seo-template-chooser", {
      scrollTo: page
        .getByTestId("home-seo-content")
        .getByRole("article", { name: "Classic" }),
    });
  });
});

test("preview tab on a phone", async ({ page, atlas }) => {
  test.skip(!atlas.isPhone, "The preview tab only exists below 1024px");

  await atlas.openEditor();
  await page.getByRole("tab", { name: "Preview PDF" }).click();
  // the PDF's canvas, in the open tab: the form's signature pads are canvases too
  await expect(
    page.getByRole("tabpanel").locator("canvas").first(),
  ).toBeVisible();
  await atlas.snap("editor/mobile-preview");
});

test("validation errors", async ({ page, atlas }) => {
  await atlas.openEditor();

  const sellerSection = page.getByTestId("seller-information-section");
  const nameInput = sellerSection.getByRole("textbox", { name: "Name" });

  await nameInput.clear();
  await expect(
    sellerSection.getByText("Seller name is required", { exact: true }),
  ).toBeVisible();
  // the toast that lists every error follows the form's debounce
  await expect(
    getToasts(page).getByText("Please fix the following errors:"),
  ).toBeVisible();
  await atlas.snap("editor/validation-error", { scrollTo: sellerSection });

  await atlas.editAndWait(async () => {
    await nameInput.fill("Northwind Design Studio");
  });
  await expect(
    sellerSection.getByText("Seller name is required", { exact: true }),
  ).toBeHidden();
  await atlas.snap("editor/validation-fixed", { scrollTo: sellerSection });
});

test("out-of-date dates", async ({ page, atlas }) => {
  await atlas.openEditor();

  const generalSection = page.getByTestId("general-information-section");

  await atlas.editAndWait(async () => {
    await generalSection
      .getByLabel("Date of issue", { exact: true })
      .fill("2026-09-15");
    await generalSection
      .getByRole("textbox", { name: "Service period start" })
      .fill("2026-09-01");
    await generalSection
      .getByRole("textbox", { name: "Service period end" })
      .fill("2026-09-30");
    await generalSection
      .getByLabel("Invoice number", { exact: true })
      .fill("1/09-2026");
  });

  const helper = page.getByTestId("out-of-date-dates-helper");

  await expect(helper).toBeVisible();
  await atlas.snap("editor/stale-dates", { scrollTo: helper });

  await atlas.editAndWait(async () => {
    await generalSection
      .getByRole("button", { name: /Set date of issue to today/ })
      .click();
  });
  await atlas.snap("editor/stale-dates-one-fixed", { scrollTo: helper });

  await atlas.editAndWait(async () => {
    await helper.getByRole("button", { name: "Update all" }).click();
  });
  await expect(page.getByText("All dates updated successfully")).toBeVisible();
  await atlas.snap("editor/dates-updated");
});

test("stripe template", async ({ page, atlas }) => {
  await atlas.openEditor();

  await page.getByRole("combobox", { name: "Template" }).selectOption("stripe");
  await page.waitForURL(/\/stripe-template/);
  await atlas.waitForPdf();
  await atlas.snap("stripe/default");

  const topLine = page.getByTestId("stripe-top-line-color");

  await atlas.editAndWait(async () => {
    await topLine.getByRole("button", { name: "Indigo" }).click();
  });
  await atlas.snap("stripe/indigo", { scrollTo: topLine });

  // the PDF prints Total excluding tax and the tax rows only for a numeric rate
  await atlas.editAndWait(async () => {
    const item = await openItemFields({ page });

    await item.locator("#itemNetPrice0").fill("1000");
    await item.locator("#itemVat0").fill("8");
    await saveItemFields(page);
  });

  const editRows = page.getByRole("button", { name: "Edit rows" });

  await atlas.snap("stripe/totals", { scrollTo: editRows });

  await editRows.click();
  const rowsDialog = page.getByRole("dialog", { name: "Totals rows" });

  await atlas.snap("stripe/totals-rows-dialog");

  await atlas.editAndWait(async () => {
    await rowsDialog
      .getByRole("switch", { name: "Show Total excluding tax in PDF" })
      .click();
    await rowsDialog.getByRole("switch", { name: "Show Total in PDF" }).click();
    await rowsDialog.getByRole("button", { name: "Done" }).click();
  });
  await atlas.snap("stripe/totals-rows-hidden", { scrollTo: editRows });
});

// The copy below the editor is server-rendered per route: switching the template in the
// editor keeps `/`'s, so the Stripe copy needs a visit to `/stripe-template` itself.
test("stripe template page", async ({ page, atlas }) => {
  await atlas.openEditor({ path: "/stripe-template" });

  const seoContent = page.getByTestId("stripe-template-seo-content");

  await atlas.snap("stripe/seo-content", {
    scrollTo: seoContent.locator("#stripe-template-seo-content-heading"),
  });
  await atlas.snap("stripe/seo-template-parts", {
    scrollTo: seoContent.getByRole("heading", {
      name: "What's on the Stripe invoice template",
    }),
  });
  await atlas.snap("stripe/seo-template-chooser", {
    scrollTo: seoContent.getByRole("article", { name: "Stripe" }),
  });
});

test("logo upload", async ({ page, atlas }) => {
  await atlas.openEditor();

  const logoInput = page.locator("#logoUpload");

  await logoInput.setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });
  await expect(
    page.getByText("Please select a valid image file (JPEG, PNG or WebP)"),
  ).toBeVisible();
  await atlas.snap("editor/logo-invalid");

  await atlas.editAndWait(async () => {
    await logoInput.setInputFiles(
      `${__dirname}/../../../e2e/fixtures/app-logo.png`,
    );
  });

  const preview = page.getByAltText("Company logo preview");

  await expect(preview).toBeVisible();
  await atlas.snap("editor/logo", { scrollTo: preview });

  await atlas.editAndWait(async () => {
    await page.getByRole("button", { name: "Remove logo" }).click();
  });
  await expect(page.getByText("Logo removed successfully!")).toBeVisible();
  await atlas.snap("editor/logo-removed");
});
