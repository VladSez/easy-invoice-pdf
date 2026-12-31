import { describe, expect, it } from "vitest";

import {
  GOOGLE_INVOICE_TEMPLATE_COPY_HREFS,
  GOOGLE_INVOICE_TEMPLATE_FILE_IDS,
  MISSING_GOOGLE_FILE_ID_PREFIX,
} from "../google-invoice-template-files";

const FILES = Object.entries(GOOGLE_INVOICE_TEMPLATE_FILE_IDS).flatMap(
  ([editor, ids]) => {
    return Object.entries(ids).map(([variantId, id]) => {
      return { name: `${editor} ${variantId}`, id };
    });
  },
);

describe("Google invoice template files", () => {
  // only in CI, so the page can be worked on (and committed) before the files exist, but
  // not merged
  it.runIf(process.env.CI).each(FILES)(
    "$name has a real Google file id",
    ({ id }) => {
      expect(id.startsWith(MISSING_GOOGLE_FILE_ID_PREFIX)).toBe(false);
      expect(id).toMatch(/^[\w-]{25,}$/);
    },
  );

  it("uses a different file for each button", () => {
    const ids = FILES.map(({ id }) => {
      return id;
    });

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links to Google's copy page, not to the shared file itself", () => {
    const { document, spreadsheets } = GOOGLE_INVOICE_TEMPLATE_COPY_HREFS;

    for (const href of Object.values(document)) {
      expect(href).toMatch(
        /^https:\/\/docs\.google\.com\/document\/d\/[\w-]+\/copy$/,
      );
    }

    for (const href of Object.values(spreadsheets)) {
      expect(href).toMatch(
        /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+\/copy$/,
      );
    }
  });
});
