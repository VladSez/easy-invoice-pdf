/**
 * The analytics event a closing rename menu reports, or `null` when the label ended where
 * it started. Typed wording is the user's own text, so it never leaves the browser: only
 * a picked suggestion, one of the app's own fixed English words, is sent by name.
 */
export function getPdfLabelChangeEvent({
  target,
  labelAtOpen,
  labelAtClose,
  suggestions,
  language,
  isPhone,
}: GetPdfLabelChangeEventArgs): PdfLabelChangeEvent | null {
  const before = labelAtOpen.trim();
  const after = labelAtClose.trim();

  if (before === after) return null;

  const context = {
    label_target: target,
    invoice_language: language,
    device: isPhone ? "phone" : "desktop",
  } as const;

  if (after === "") {
    return { event: PDF_LABEL_EVENTS.reset, data: context };
  }

  const isSuggestion = suggestions.includes(after);

  return {
    event: PDF_LABEL_EVENTS.renamed,
    data: {
      ...context,
      from_suggestion: isSuggestion,
      suggestion: isSuggestion ? after : undefined,
      label_length: after.length,
      was_renamed_before: before !== "",
    },
  };
}

/** The rename menu's events, named apart from every other event in the app. */
export const PDF_LABEL_EVENTS = {
  /** The chip was clicked and its menu opened. */
  opened: "pdf_label_menu_opened",
  /** The menu closed with new wording for the label. */
  renamed: "pdf_label_renamed",
  /** The menu closed with the label emptied, so the PDF prints its default again. */
  reset: "pdf_label_reset_to_default",
} as const;

interface GetPdfLabelChangeEventArgs {
  /** Which column or label the menu renames, e.g. `grossAmount` or `accountNumber`. */
  target: string;
  /** The field's value when the menu opened. */
  labelAtOpen: string;
  /** The field's value when the menu closed. */
  labelAtClose: string;
  /** The suggestions the menu offered; empty when the invoice isn't in English. */
  suggestions: readonly string[];
  /** The invoice's PDF language. */
  language: string;
  /** Whether the menu was the phone's dialog rather than the desktop popover. */
  isPhone: boolean;
}

interface PdfLabelChangeEvent {
  /** One of the rename menu's event names. */
  event: (typeof PDF_LABEL_EVENTS)["renamed" | "reset"];
  /** The event's properties; never the typed wording. */
  data: Record<string, string | number | boolean | undefined>;
}
