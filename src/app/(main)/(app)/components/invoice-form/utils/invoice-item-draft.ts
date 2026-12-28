import type {
  UseFormClearErrors,
  UseFormGetValues,
  UseFormSetValue,
} from "react-hook-form";

import { ITEM_COLUMN_LABEL_FIELDS } from "@/app/(main)/(app)/utils/item-column-labels";
import {
  type InvoiceData,
  type InvoiceItemData,
  invoiceSchema,
} from "@/app/schema";

import { calculateItemTotals } from "./calculate-item-totals";

/** The invoice's own fields that an item's fields also change: column names and columns. */
const SHARED_ITEM_FIELDS = [
  ...Object.values(ITEM_COLUMN_LABEL_FIELDS),
  "taxLabelText",
  "customColumnLabel",
  "extraCustomColumns",
] as const satisfies ReadonlyArray<keyof InvoiceData>;

/**
 * Whether the item dialog holds anything Cancel would lose. Number inputs give back
 * strings, and an empty field may be stored as nothing at all, so a value retyped as it
 * was, or a section opened and left empty, is no change. Nor are the calculated amounts,
 * which the dialog may only be catching up on.
 */
export function hasItemDraftChanged({
  initialDraft,
  draft,
}: ItemDraftComparison) {
  return toComparable(initialDraft) !== toComparable(draft);
}

/**
 * What keeps the item dialog from saving: the item's own errors, and new ones in the
 * fields it shares with the invoice. Errors elsewhere, or that were there before, stay
 * out: the dialog doesn't show those fields, so nobody could fix them in it.
 */
export function getItemDraftIssues({
  initialDraft,
  draft,
  index,
}: GetItemDraftIssuesArgs) {
  const earlierIssues = new Set(
    getIssues(initialDraft).map((issue) => {
      return issue.path.join(".");
    }),
  );

  return getIssues(draft).filter((issue) => {
    const [field, itemIndex] = issue.path;

    if (field === "items") {
      return itemIndex === index;
    }

    return (
      SHARED_ITEM_FIELDS.some((sharedField) => {
        return sharedField === field;
      }) && !earlierIssues.has(issue.path.join("."))
    );
  });
}

/**
 * Writes the item dialog's draft to the invoice form: the item itself, whatever it changed
 * on the others (a removed custom column drops their values too) and the shared fields.
 * Only what differs is set, so the other items keep their errors and don't re-render.
 */
export function applyItemDraft({
  draft,
  index,
  isNew,
  getValues,
  setValue,
  clearErrors,
  addItem,
}: ApplyItemDraftArgs) {
  // calculated here rather than left to `ItemTotalsSync`, which waits while any other
  // item on the invoice has an error
  const savedItem = calculateItemTotals(draft.items[index]);

  if (!savedItem) return;

  for (const field of SHARED_ITEM_FIELDS) {
    if (!isSame(getValues(field), draft[field])) {
      setValue(field, draft[field], { shouldDirty: true });
      clearErrors(field);
    }
  }

  // a new item isn't in the invoice yet, and may sit between two that are
  const nextItems = [...draft.items];

  if (isNew) {
    nextItems.splice(index, 1);
  } else {
    nextItems[index] = savedItem;
  }

  getValues("items").forEach((currentItem, itemIndex) => {
    const nextItem = nextItems[itemIndex];

    if (nextItem && !isSame(currentItem, nextItem)) {
      setValue(`items.${itemIndex}`, nextItem, { shouldDirty: true });
    }
  });

  if (isNew) {
    addItem(savedItem);

    return;
  }

  // the draft was checked before saving; the form's own check runs only after a pause,
  // and the card would list the errors just fixed until then
  clearErrors(`items.${index}`);
}

function getIssues(invoice: InvoiceData) {
  const result = invoiceSchema.safeParse(invoice);

  return result.success ? [] : result.error.issues;
}

function isSame(first: unknown, second: unknown) {
  return JSON.stringify(first) === JSON.stringify(second);
}

/** Worked out from the other fields, never typed. */
const CALCULATED_FIELDS: ReadonlySet<string> = new Set([
  "discountAmount",
  "netAmount",
  "vatAmount",
  "preTaxAmount",
]);

/** The invoice as text: numbers as typed, empty values and calculated amounts left out. */
function toComparable(invoice: InvoiceData) {
  return JSON.stringify(invoice, (key, value: unknown) => {
    if (CALCULATED_FIELDS.has(key)) return undefined;

    if (typeof value === "number") return String(value);

    if (value === "" || (Array.isArray(value) && value.length === 0)) {
      return undefined;
    }

    return value;
  });
}

interface ItemDraftComparison {
  /** The invoice as the dialog opened. */
  initialDraft: InvoiceData;
  /** The invoice as the dialog's fields hold it now. */
  draft: InvoiceData;
}

interface GetItemDraftIssuesArgs extends ItemDraftComparison {
  /** Position of the dialog's item in the draft's `items`. */
  index: number;
}

interface ApplyItemDraftArgs {
  /** The dialog's draft, already checked. */
  draft: InvoiceData;
  /** Position of the dialog's item in the draft's `items`. */
  index: number;
  /** The item isn't in the invoice yet. */
  isNew: boolean;
  getValues: UseFormGetValues<InvoiceData>;
  setValue: UseFormSetValue<InvoiceData>;
  clearErrors: UseFormClearErrors<InvoiceData>;
  /** Puts a new item in the invoice, at the draft's `index`. */
  addItem: (item: InvoiceItemData) => void;
}
