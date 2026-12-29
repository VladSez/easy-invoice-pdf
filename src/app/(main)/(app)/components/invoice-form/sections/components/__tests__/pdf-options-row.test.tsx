// @vitest-environment happy-dom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getInitialInvoiceData } from "@/app/constants";
import type { InvoiceData } from "@/app/schema";
import { TooltipProvider } from "@/components/ui/tooltip";
import "@testing-library/jest-dom/vitest";

vi.mock("@/lib/analytics/track-event", () => {
  return {
    trackEvent: vi.fn(),
  };
});

import { trackEvent } from "@/lib/analytics/track-event";

import { PdfLabelMenu } from "../pdf-label-menu";
import { PdfOptionsRow } from "../pdf-options-row";

/** The row, beside item 1's Net amount pencil, which renames the same field. */
function Harness() {
  const { control } = useForm<InvoiceData>({
    defaultValues: getInitialInvoiceData(),
  });

  return (
    <TooltipProvider delayDuration={0}>
      <PdfLabelMenu control={control} target="net" taxLabelText="VAT" />
      <PdfOptionsRow control={control} taxLabelText="VAT" />
    </TooltipProvider>
  );
}

function getRow() {
  return screen.getByRole("region", { name: "Show in PDF" });
}

async function openPdfOptionsDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(within(getRow()).getByRole("button", { name: "Edit" }));

  return await screen.findByRole("dialog", {
    name: "Number column and VAT summary table",
  });
}

describe("PdfOptionsRow", () => {
  afterEach(() => {
    cleanup();
  });

  it("names the parts the PDF shows, and says when both are off", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    expect(getRow()).toHaveTextContent("Number column, VAT summary table");

    const flip = async (name: string) => {
      const dialog = await openPdfOptionsDialog(user);
      await user.click(within(dialog).getByRole("switch", { name }));
      await user.click(within(dialog).getByRole("button", { name: "Done" }));
    };

    await flip("Number column");
    expect(getRow()).toHaveTextContent(/Show in PDFVAT summary table/);

    await flip("VAT summary table");
    expect(getRow()).toHaveTextContent(
      "Number column and VAT summary table are off",
    );

    await flip("Number column");
    expect(getRow()).toHaveTextContent(/Show in PDFNumber columnEdit$/);
  });
});

describe("PdfOptionsRow's Edit dialog", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renames the number column heading and the summary's rate and total", async () => {
    const user = userEvent.setup();

    render(<Harness />);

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

    render(<Harness />);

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

    // item 1's Net amount pencil, which names the same field
    expect(screen.getByTestId("netPdfLabelButton")).toHaveAccessibleName(
      "Rename the 'Subtotal' column in the PDF",
    );
  });

  it("saves the summary's 'Net' suggestion for both tables", async () => {
    const user = userEvent.setup();

    render(<Harness />);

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

    render(<Harness />);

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

  it("reports each flip of its switches", async () => {
    const user = userEvent.setup();

    render(<Harness />);

    const dialog = await openPdfOptionsDialog(user);

    await user.click(
      within(dialog).getByRole("switch", { name: "Number column" }),
    );
    await user.click(
      within(dialog).getByRole("switch", { name: "VAT summary table" }),
    );

    expect(vi.mocked(trackEvent).mock.calls).toEqual([
      [{ event: "item_number_column_toggle", data: { is_visible: false } }],
      [{ event: "vat_summary_table_toggle", data: { is_visible: false } }],
    ]);
  });
});
