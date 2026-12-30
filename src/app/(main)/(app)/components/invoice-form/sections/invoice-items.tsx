import { ChevronUp, Copy, Plus } from "lucide-react";
import { memo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  type Control,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFieldArrayAppend,
  type UseFieldArrayInsert,
  type UseFormClearErrors,
  type UseFormGetValues,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";

import { CollapseTooltip } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapse-tooltip";
import {
  DeleteInvoiceItemDialog,
  type ItemPendingDeletion,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/delete-invoice-item-dialog";
import { InvoiceItemCard } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-card";
import { InvoiceItemDialog } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-dialog";
import { InvoiceItemFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-fields";
import { PdfOptionsRow } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-options-row";
import {
  applyItemDraft,
  copyInvoiceData,
} from "@/app/(main)/(app)/components/invoice-form/utils/invoice-item-draft";
import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import {
  type InvoiceData,
  type InvoiceItemData,
  type SupportedCurrencies,
  type SupportedLanguages,
  type SupportedNumberFormatLocale,
  MAX_INVOICE_ITEMS,
  SINGLE_ITEM_COLLAPSED_LOCAL_STORAGE_KEY,
} from "@/app/schema";
import { Button } from "@/components/ui/button";
import { CustomTooltip } from "@/components/ui/tooltip";
import { useIsPhoneWidthOnClient } from "@/hooks/use-media-query";
import { trackEvent } from "@/lib/analytics/track-event";

export const InvoiceItems = memo(function InvoiceItems({
  control,
  fields,
  handleRemoveInvoiceItem,
  errors,
  currency,
  append,
  insert,
  template,
  taxLabelText,
  numberFormatLocale,
  language,
  getValues,
  setValue,
  clearErrors,
}: InvoiceItemsSettingsProps) {
  const [itemPendingDeletion, setItemPendingDeletion] =
    useState<ItemPendingDeletion | null>(null);
  const addItemButtonRef = useRef<HTMLButtonElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [itemDialog, setItemDialog] = useState<ItemDialogState | null>(null);
  const focusAfterDialogRef = useRef<FocusTarget>({ button: "add" });

  const isPhone = useIsPhoneWidthOnClient();
  const [isSingleItemCollapsed, setIsSingleItemCollapsed] = useState(() => {
    return (
      getAppStorageItem(SINGLE_ITEM_COLLAPSED_LOCAL_STORAGE_KEY) === "true"
    );
  });

  const hasReachedItemLimit = fields.length >= MAX_INVOICE_ITEMS;
  const canDeleteItems = fields.length > 1;
  // a single item is edited in place where there is room for it, unless it was collapsed to
  // a card; several items, and every item on a phone, are cards that open in a dialog. So is
  // a single item whose dialog was open when a phone was turned on its side, or its fields
  // would be on the page twice
  const isItemOpenInDialog = itemDialog?.isOpen === true && !itemDialog.isNew;
  const canEditInPlace = fields.length === 1 && !isPhone;
  const isEditedInPlace =
    canEditInPlace && !isSingleItemCollapsed && !isItemOpenInDialog;

  const saveSingleItemCollapsed = (isCollapsed: boolean) => {
    setIsSingleItemCollapsed(isCollapsed);
    setAppStorageItem({
      key: SINGLE_ITEM_COLLAPSED_LOCAL_STORAGE_KEY,
      value: String(isCollapsed),
    });
  };

  const toggleSingleItem = ({ isCollapsed }: ToggleSingleItemArgs) => {
    // rendered right away, so the button that takes the pressed one's place can get focus
    flushSync(() => {
      saveSingleItemCollapsed(isCollapsed);
    });
    focusItemButton({ button: isCollapsed ? "edit" : "collapse", index: 0 });
  };

  const openItemDialog = ({
    index,
    isNew,
    copiedFrom = null,
  }: OpenItemDialogArgs) => {
    // a copy, so nothing the dialog changes reaches the invoice before it's saved
    const initialDraft = copyInvoiceData(getValues());

    if (isNew) {
      initialDraft.items.splice(
        index,
        0,
        copiedFrom === null
          ? { ...NEW_INVOICE_ITEM }
          : // a deep copy: the values of the custom columns are an array
            copyInvoiceData(initialDraft.items[copiedFrom]),
      );
    }

    focusAfterDialogRef.current = getOpenerButton({ index, isNew, copiedFrom });

    const nextItemDialog: ItemDialogState = {
      openCount: (itemDialog?.openCount ?? 0) + 1,
      isOpen: true,
      initialDraft,
      index,
      isNew,
      copiedFrom,
    };

    setItemDialog(nextItemDialog);
  };

  const closeItemDialog = () => {
    // kept in state, closed, so the dialog can fade out with its content
    setItemDialog((previous) => {
      return previous ? { ...previous, isOpen: false } : null;
    });
  };

  const duplicateItem = (index: number) => {
    // the copy goes right after the item it was made from, once its dialog is saved
    openItemDialog({ index: index + 1, isNew: true, copiedFrom: index });
  };

  return (
    <>
      {isEditedInPlace ? (
        <div
          role="group"
          aria-label="Item 1"
          className="mb-3 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-950">Item 1</span>
            <CollapseTooltip action="collapse">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-[13px] font-normal text-slate-700"
                aria-label="Collapse Invoice Item 1"
                data-item-collapse={0}
                onClick={() => {
                  toggleSingleItem({ isCollapsed: true });
                }}
              >
                <ChevronUp className="size-3.5" />
                Collapse
              </Button>
            </CollapseTooltip>
          </div>
          <InvoiceItemFields
            control={control}
            index={0}
            errors={errors}
            currency={currency}
            template={template}
            taxLabelText={taxLabelText}
            numberFormatLocale={numberFormatLocale}
            language={language}
            getValues={getValues}
            setValue={setValue}
            clearErrors={clearErrors}
          />
          <Button
            variant="outline"
            className="w-full gap-2"
            disabled={hasReachedItemLimit}
            data-item-duplicate={0}
            onClick={() => {
              duplicateItem(0);
            }}
          >
            <Copy className="size-4" />
            Duplicate item
          </Button>
        </div>
      ) : (
        <>
          <ItemsOverview
            control={control}
            itemCount={fields.length}
            currency={currency}
            numberFormatLocale={numberFormatLocale}
            template={template}
          />
          <div className="mb-3 flex flex-col gap-3">
            {fields.map((field, index) => {
              return (
                <InvoiceItemCard
                  key={field.id}
                  control={control}
                  index={index}
                  itemErrors={errors.items?.[index]}
                  currency={currency}
                  numberFormatLocale={numberFormatLocale}
                  template={template}
                  taxLabelText={taxLabelText}
                  canDuplicate={!hasReachedItemLimit}
                  opensInPlace={canEditInPlace}
                  onEdit={() => {
                    if (canEditInPlace) {
                      toggleSingleItem({ isCollapsed: false });
                    } else {
                      openItemDialog({ index, isNew: false });
                    }
                  }}
                  onDuplicate={() => {
                    duplicateItem(index);
                  }}
                  onDelete={
                    canDeleteItems
                      ? (trigger) => {
                          // Radix returns focus to its `Trigger` on close, and this
                          // dialog is controlled rather than triggered, so remember the
                          // button ourselves.
                          deleteTriggerRef.current = trigger;

                          // Read the name from the form rather than from the parent's
                          // debounced copy of it, so the dialog names what the user is
                          // actually looking at.
                          setItemPendingDeletion({
                            index,
                            name: getValues(`items.${index}.name`),
                          });
                        }
                      : undefined
                  }
                />
              );
            })}
          </div>
        </>
      )}

      <CustomTooltip
        trigger={
          <Button
            ref={addItemButtonRef}
            onClick={() => {
              openItemDialog({ index: fields.length, isNew: true });
            }}
            variant="default"
            disabled={hasReachedItemLimit}
            className="w-full gap-2"
          >
            <Plus className="size-4" />
            Add invoice item
          </Button>
        }
        content={
          hasReachedItemLimit
            ? `Invoices support at most ${MAX_INVOICE_ITEMS} line items`
            : "Add a new line item with name, quantity, price and tax details"
        }
        side="bottom"
        showArrow
      />

      {/* the Stripe template prints neither a number column nor a summary table */}
      {template === "default" ? (
        <div className="mt-4">
          <PdfOptionsRow control={control} taxLabelText={taxLabelText} />
        </div>
      ) : null}

      {itemDialog ? (
        <InvoiceItemDialog
          key={itemDialog.openCount}
          isOpen={itemDialog.isOpen}
          initialDraft={itemDialog.initialDraft}
          index={itemDialog.index}
          isNew={itemDialog.isNew}
          copiedFrom={itemDialog.copiedFrom}
          numberFormatLocale={numberFormatLocale}
          onSave={(draft) => {
            const { index, isNew, copiedFrom } = itemDialog;

            applyItemDraft({
              draft,
              index,
              isNew,
              getValues,
              setValue,
              clearErrors,
              addItem: (item) => {
                if (copiedFrom === null) {
                  append(item, { shouldFocus: false });
                } else {
                  insert(index, item, { shouldFocus: false });
                }
              },
            });
            focusAfterDialogRef.current = { button: "edit", index };
            closeItemDialog();

            if (isNew) {
              trackEvent({
                event:
                  copiedFrom === null
                    ? "add_invoice_item"
                    : "duplicate_invoice_item",
              });
            }
          }}
          onClose={closeItemDialog}
          onCloseAutoFocus={() => {
            const target = focusAfterDialogRef.current;

            if (target.button === "add") {
              addItemButtonRef.current?.focus();

              return;
            }

            if (itemDialog.isNew && target.button === "edit") {
              scrollItemCardIntoView(target.index);
            }

            // a single item edited in place has no Edit or Expand button
            if (!focusItemButton(target)) {
              addItemButtonRef.current?.focus({ preventScroll: true });
            }
          }}
        />
      ) : null}

      <DeleteInvoiceItemDialog
        itemPendingDeletion={itemPendingDeletion}
        onClose={() => {
          return setItemPendingDeletion(null);
        }}
        onConfirm={(index) => {
          // the item that's left stays the card it was, rather than opening on its own
          if (fields.length === 2) {
            saveSingleItemCollapsed(true);
          }

          handleRemoveInvoiceItem(index);
        }}
        addItemButtonRef={addItemButtonRef}
        deleteTriggerRef={deleteTriggerRef}
      />
    </>
  );
});

/** The button that opened the dialog, which gets focus back when it's cancelled. */
function getOpenerButton({
  index,
  isNew,
  copiedFrom,
}: Required<OpenItemDialogArgs>): FocusTarget {
  if (copiedFrom !== null) return { button: "duplicate", index: copiedFrom };

  return isNew ? { button: "add" } : { button: "edit", index };
}

/** The count and gross total of every item, above their cards. */
function ItemsOverview({
  control,
  itemCount,
  currency,
  numberFormatLocale,
  template,
}: ItemsOverviewProps) {
  const items = useWatch({ control, name: "items" });

  const grossTotal = items.reduce((sum, item) => {
    // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- amounts can come back as strings at runtime, the schema type says number
    return sum + (Number(item.preTaxAmount) || 0);
  }, 0);

  return (
    <p className="mb-3 text-sm tabular-nums text-slate-600 [overflow-wrap:anywhere]">
      {itemCount} {itemCount === 1 ? "item" : "items"} ·{" "}
      {formatMoneyForTemplate({
        amount: grossTotal,
        currency,
        numberFormatLocale,
        template,
      })}
    </p>
  );
}

const NEW_INVOICE_ITEM = {
  invoiceItemNumberIsVisible: true,
  name: "",
  nameFieldIsVisible: true,
  amount: 1,
  amountFieldIsVisible: true,
  unit: "",
  unitFieldIsVisible: true,
  netPrice: 0,
  netPriceFieldIsVisible: true,
  vat: "NP",
  vatFieldIsVisible: true,
  netAmount: 0,
  netAmountFieldIsVisible: true,
  vatAmount: 0,
  vatAmountFieldIsVisible: true,
  preTaxAmount: 0,
  preTaxAmountFieldIsVisible: true,
  discountType: "percentage",
  discountValue: 0,
  discountLabel: "",
  discountAmount: 0,
  typeOfGTU: "",
  typeOfGTUFieldIsVisible: true,
  extraCustomColumnValues: [],
} as const satisfies InvoiceItemData;

/** Space kept above an item card scrolled to the top. */
const ITEM_CARD_SCROLL_GAP = 12;

/**
 * Scrolls an item card to just below the top of whatever scrolls it: the form's own box
 * on phones, its column on desktop. Only that box moves, so the page header and the phone
 * dock stay where they are.
 */
function scrollItemCardIntoView(index: number) {
  const card = getItemButton({ button: "edit", index })?.closest<HTMLElement>(
    '[role="group"]',
  );

  if (!card) return;

  const scroller = getScrollParent(card);
  const isPage = scroller === document.scrollingElement;
  const scrollerTop = isPage ? 0 : scroller.getBoundingClientRect().top;
  const top =
    card.getBoundingClientRect().top -
    scrollerTop +
    scroller.scrollTop -
    ITEM_CARD_SCROLL_GAP;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  scroller.scrollTo({
    top: Math.max(0, top),
    behavior: prefersReducedMotion ? "auto" : "smooth",
  });
}

/**
 * Focuses one of an item's buttons without scrolling. A button, so no keyboard opens on a
 * phone. Returns whether the item has that button.
 */
function focusItemButton({ button, index }: ItemButtonTarget) {
  const itemButton = getItemButton({ button, index });

  itemButton?.focus({ preventScroll: true });

  return itemButton !== null;
}

function getItemButton({ button, index }: ItemButtonTarget) {
  return document.querySelector<HTMLElement>(
    `[data-item-${button}="${index}"]`,
  );
}

/** The nearest ancestor that scrolls vertically, or the page. */
function getScrollParent(element: HTMLElement): Element {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);

    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
  }

  return document.scrollingElement ?? document.documentElement;
}

interface InvoiceItemsSettingsProps {
  control: Control<InvoiceData>;
  fields: FieldArrayWithId<InvoiceData, "items">[];
  handleRemoveInvoiceItem: (index: number) => void;
  append: UseFieldArrayAppend<InvoiceData, "items">;
  /** Places a copy right after the item it was made from, for Duplicate. */
  insert: UseFieldArrayInsert<InvoiceData, "items">;
  errors: FieldErrors<InvoiceData>;
  currency: SupportedCurrencies;
  template: InvoiceData["template"];
  taxLabelText: string;
  /** The invoice's number format, already resolved against its language. */
  numberFormatLocale: SupportedNumberFormatLocale;
  /** The PDF's language, for the unit price written out in words. */
  language: SupportedLanguages;
  getValues: UseFormGetValues<InvoiceData>;
  setValue: UseFormSetValue<InvoiceData>;
  /** Clears validation errors, for custom-column values that move or go away. */
  clearErrors: UseFormClearErrors<InvoiceData>;
}

interface OpenItemDialogArgs {
  /** Position of the item to edit, or the one the new item gets. */
  index: number;
  isNew: boolean;
  /** Position of the item to fill a new one in from; left out, it starts empty. */
  copiedFrom?: number | null;
}

interface ToggleSingleItemArgs {
  isCollapsed: boolean;
}

/** A button on an item's card, or around the item edited in place. */
interface ItemButtonTarget {
  button: "edit" | "duplicate" | "collapse";
  /** Position of the item. */
  index: number;
}

/** Where focus goes once the item dialog has closed. */
type FocusTarget = ItemButtonTarget | { button: "add" };

interface ItemDialogState extends Required<OpenItemDialogArgs> {
  /** Counts openings, so each one mounts a dialog with a fresh draft. */
  openCount: number;
  isOpen: boolean;
  /** The invoice as the dialog opened, with a new item already in it. */
  initialDraft: InvoiceData;
}

interface ItemsOverviewProps {
  control: Control<InvoiceData>;
  itemCount: number;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
}
