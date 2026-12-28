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
 * A deep copy of invoice data, which is plain objects, arrays and simple values. Not
 * `structuredClone()`: it is missing before Safari 15.4, which `.browserslistrc` still
 * targets, and Next does not polyfill it.
 */
export function copyInvoiceData<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry: unknown) => {
      return copyInvoiceData(entry);
    }) as T;
  }

  if (typeof value === "object" && value !== null) {
    const copy: Record<string, unknown> = {};

    for (const [key, entry] of Object.entries(value)) {
      copy[key] = copyInvoiceData(entry as unknown);
    }

    return copy as T;
  }

  return value;
}

/**
 * The invoice form's values under an open item dialog: its first draft, without the item
 * it is adding. They can be ahead of the last saved invoice, which skips invalid edits.
 */
export function getInvoiceUnderDialog({
  initialDraft,
  index,
  isNew,
}: GetInvoiceUnderDialogArgs) {
  const invoice = copyInvoiceData(initialDraft);

  if (isNew) invoice.items.splice(index, 1);

  return invoice;
}

/**
 * The custom columns the item dialog was naming, by position: those whose name changed,
 * and the first one when it was just turned on and has no name yet.
 */
export function getColumnsBeingNamed({
  initialDraft,
  draft,
}: ItemDraftComparison) {
  const [initialLabels, labels] = [initialDraft, draft].map((invoice) => {
    return [
      invoice.customColumnLabel ?? "",
      ...(invoice.extraCustomColumns ?? []).map((column) => {
        return column.label ?? "";
      }),
    ];
  });

  const isFirstJustTurnedOn =
    !labels[0] &&
    Boolean(draft.items[0]?.typeOfGTUFieldIsVisible) &&
    !initialDraft.items[0]?.typeOfGTUFieldIsVisible;

  return labels.flatMap((label, position) => {
    const isBeingNamed =
      label !== initialLabels[position] ||
      (position === 0 && isFirstJustTurnedOn);

    return isBeingNamed ? [position] : [];
  });
}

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
 * What keeps the item dialog from saving: the item's own errors, and those in the fields
 * it shares with the invoice. Errors elsewhere, or in a shared field left as it was, stay
 * out: the dialog may not show those fields, so nobody could fix them in it.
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

    const isShared = SHARED_ITEM_FIELDS.some((sharedField) => {
      return sharedField === field;
    });

    if (!isShared) return false;

    // removing a column moves the ones after it, so a name is looked up by its text
    if (field === "extraCustomColumns") {
      const label = getValueAt({ invoice: draft, path: issue.path });

      return !initialDraft.extraCustomColumns?.some((column) => {
        return column.label === label;
      });
    }

    const isLeftAsItWas =
      earlierIssues.has(issue.path.join(".")) &&
      isSame({
        first: getValueAt({ invoice: initialDraft, path: issue.path }),
        second: getValueAt({ invoice: draft, path: issue.path }),
      });

    return !isLeftAsItWas;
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
    if (!isSame({ first: getValues(field), second: draft[field] })) {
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

    if (nextItem && !isSame({ first: currentItem, second: nextItem })) {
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

function isSame({ first, second }: IsSameArgs) {
  return JSON.stringify(first) === JSON.stringify(second);
}

/** The value an issue's path points at, `undefined` when there is none. */
function getValueAt({ invoice, path }: GetValueAtArgs) {
  return path.reduce<unknown>((value, key) => {
    return typeof value === "object" && value !== null
      ? (value as Record<PropertyKey, unknown>)[key]
      : undefined;
  }, invoice);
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

interface IsSameArgs {
  first: unknown;
  second: unknown;
}

interface GetValueAtArgs {
  invoice: InvoiceData;
  /** The keys to follow, as in a zod issue's `path`. */
  path: ReadonlyArray<PropertyKey>;
}

interface ItemDraftComparison {
  /** The invoice as the dialog opened. */
  initialDraft: InvoiceData;
  /** The invoice as the dialog's fields hold it now. */
  draft: InvoiceData;
}

interface GetInvoiceUnderDialogArgs {
  /** The invoice as the dialog opened, with a new item already in its `items`. */
  initialDraft: InvoiceData;
  /** Position of the dialog's item in the draft's `items`. */
  index: number;
  /** The item isn't in the invoice yet. */
  isNew: boolean;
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
