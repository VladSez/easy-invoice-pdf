import { expect, test } from "@playwright/test";

import { BUG_REPORT_URL, DISCORD_BUG_REPORTS_URL } from "@/config";

import { getDownloadPdfLink } from "./utils/pdf-download";

/**
 * The PDF is rendered in the browser with react-pdf, which downloads the invoice
 * fonts over the network. If those requests fail the PDF cannot be generated, and
 * the app has to tell the user instead of silently rendering nothing.
 *
 * Blocking the font requests is the closest deterministic simulation of that
 * failure (a CDN outage or an offline user).
 */
test.describe("PDF generation errors", () => {
  /**
   * Before each test, intercept all network requests for .ttf font files
   * (which are required for rendering the PDF) and abort them.
   * This simulates a situation where the necessary fonts cannot be loaded
   * (e.g., a CDN outage or being offline), forcing the PDF generation to fail.
   */
  test.beforeEach(async ({ page }) => {
    await page.route("**/*.ttf", (route) => {
      return route.abort();
    });
  });

  test("shows the error toast with recovery steps when the PDF cannot be generated", async ({
    page,
  }) => {
    await page.goto("/");

    // sonner renders the toast into a list item, we scope to it so the
    // assertions below cannot pass on text found elsewhere on the page
    const errorToast = page
      .getByRole("listitem")
      .filter({ hasText: "Error Generating PDF Document" });

    await expect(errorToast).toBeVisible();

    // the toast tells the user what to do next
    await expect(errorToast).toContainText("Reload the page");
    await expect(errorToast).toContainText(
      "Try using a different browser (Chrome or Firefox recommended)",
    );

    await expect(
      errorToast.getByRole("link", { name: "Discord" }),
    ).toHaveAttribute("href", DISCORD_BUG_REPORTS_URL);

    await expect(
      errorToast.getByRole("link", { name: "submit a bug report" }),
    ).toHaveAttribute("href", BUG_REPORT_URL);
  });

  // on a phone the preview sits in its own tab, closed until the user opens it
  test("the preview pane shows the error with a Discord link to report it @desktop-only", async ({
    page,
  }) => {
    await page.goto("/");

    const previewError = page
      .locator("p")
      .filter({ hasText: "please report it on" });

    await expect(previewError).toBeVisible();

    await expect(
      previewError.getByRole("link", { name: "Discord" }),
    ).toHaveAttribute("href", DISCORD_BUG_REPORTS_URL);
  });

  test("clicking download when no PDF is available explains why", async ({
    page,
  }) => {
    await page.goto("/");

    // wait for the failure to surface before clicking download
    await expect(page.getByText("Error Generating PDF Document")).toBeVisible();

    const downloadPdfLink = getDownloadPdfLink(page);

    // there is no generated file to point at
    await expect(downloadPdfLink).toHaveAttribute("href", "#");

    await downloadPdfLink.click();

    await expect(
      page.getByText(
        "File not available. Please try again in different browser.",
      ),
    ).toBeVisible();
  });

  test("the Stripe template surfaces the same error", async ({ page }) => {
    await page.goto("/stripe-template");

    await expect(page.getByText("Error Generating PDF Document")).toBeVisible();
  });
});
