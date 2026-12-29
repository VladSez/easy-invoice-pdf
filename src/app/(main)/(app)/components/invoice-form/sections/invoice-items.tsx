import { ChevronUp, Copy, Info, Plus } from "lucide-react";
import {
  memo,
  type RefObject,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  type Control,
  Controller,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFieldArrayAppend,
  type UseFieldArrayInsert,
  type UseFormClearErrors,
  type UseFormGetValues,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";

import {
  DeleteInvoiceItemDialog,
  type ItemPendingDeletion,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/delete-invoice-item-dialog";
import { EditRowsDialog } from "@/app/(main)/(app)/components/invoice-form/sections/components/edit-rows-dialog";
import { InvoiceItemCard } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-card";
import { InvoiceItemDialog } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-dialog";
import { InvoiceItemFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-fields";
import { PdfLabelMenu } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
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
  type AmountColumn,
  getDefaultVatSummaryColumnLabel,
} from "@/app/(main)/(app)/utils/item-column-labels";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CustomTooltip } from "@/components/ui/tooltip";
import { useIsPhoneWidthOnClient } from "@/hooks/use-media-query";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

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
  openItemDialogRef,
}: InvoiceItemsSettingsProps) {
  const [itemPendingDeletion, setItemPendingDeletion] =
    useState<ItemPendingDeletion | null>(null);
  const addItemButtonRef = useRef<HTMLButtonElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement | null>(null);
  // a dialog left open when the form was rebuilt for the other layout opens again
  const [itemDialog, setItemDialog] = useState(() => {
    return openItemDialogRef?.current ?? null;
  });
  const focusAfterDialogRef = useRef<FocusTarget>(
    itemDialog ? getOpenerButton(itemDialog) : { button: "add" },
  );

  const rememberDraft = useCallback(
    (draft: InvoiceData) => {
      if (openItemDialogRef?.current) {
        openItemDialogRef.current = {
          ...openItemDialogRef.current,
          unsavedDraft: draft,
        };
      }
    },
    [openItemDialogRef],
  );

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
  // a single item whose dialog was open when the layout switched, or its fields would be on
  // the page twice
  const isItemOpenInDialog = itemDialog?.isOpen === true && !itemDialog.isNew;
  const canEditInPlace = fields.length === 1 && !isPhone;
  const isEditedInPlace =
    canEditInPlace && !isSingleItemCollapsed && !isItemOpenInDialog;

  const toggleSingleItem = ({ isCollapsed }: ToggleSingleItemArgs) => {
    // rendered right away, so the button that takes the pressed one's place can get focus
    flushSync(() => {
      setIsSingleItemCollapsed(isCollapsed);
    });
    setAppStorageItem({
      key: SINGLE_ITEM_COLLAPSED_LOCAL_STORAGE_KEY,
      value: String(isCollapsed),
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
      unsavedDraft: null,
      index,
      isNew,
      copiedFrom,
    };

    if (openItemDialogRef) openItemDialogRef.current = nextItemDialog;
    setItemDialog(nextItemDialog);
  };

  const closeItemDialog = () => {
    if (openItemDialogRef) openItemDialogRef.current = null;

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
            <Button
              variant="ghost"
              size="sm"
              className="-mr-2 h-8 gap-1.5 px-2 text-[13px] font-normal text-slate-700"
              aria-label="Collapse Invoice Item 1"
              data-item-collapse={0}
              onClick={() => {
                toggleSingleItem({ isCollapsed: true });
              }}
            >
              <ChevronUp className="size-3.5" />
              Collapse
            </Button>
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

      {itemDialog ? (
        <InvoiceItemDialog
          key={itemDialog.openCount}
          isOpen={itemDialog.isOpen}
          initialDraft={itemDialog.initialDraft}
          unsavedDraft={itemDialog.unsavedDraft}
          index={itemDialog.index}
          isNew={itemDialog.isNew}
          copiedFrom={itemDialog.copiedFrom}
          numberFormatLocale={numberFormatLocale}
          onDraftChange={rememberDraft}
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

            // a single item edited in place has no Edit button
            if (!focusItemButton(target)) {
              addItemButtonRef.current?.focus({ preventScroll: true });
            }
          }}
        />
      ) : null}

      {/* the Stripe template prints neither a number column nor a summary table */}
      {template === "default" ? (
        <PdfOptionsCard control={control} taxLabelText={taxLabelText} />
      ) : null}

      <DeleteInvoiceItemDialog
        itemPendingDeletion={itemPendingDeletion}
        onClose={() => {
          return setItemPendingDeletion(null);
        }}
        onConfirm={handleRemoveInvoiceItem}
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

/**
 * The invoice-wide switches for the items table, grouped under "Show in PDF", with an
 * "Edit" button whose dialog also renames what the number column and the summary table
 * print. Hiding is the common action, so the switches stay on the card.
 */
function PdfOptionsCard({ control, taxLabelText }: PdfOptionsCardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="mt-4 flex flex-col rounded-lg border px-4 pb-1 pt-2"
    >
      <div className="mb-1 flex min-h-9 items-center justify-between gap-3">
        <h3
          id={headingId}
          className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
        >
          Show in PDF
        </h3>
        <PdfOptionsDialog control={control} taxLabelText={taxLabelText} />
      </div>
      <PdfOptionRow
        control={control}
        name="items.0.invoiceItemNumberIsVisible"
        label="Number column"
        description="Numbers each item 1, 2, 3…"
        tooltip="Show the number column in the PDF"
      />
      <PdfOptionRow
        control={control}
        name="vatTableSummaryIsVisible"
        label={`${taxLabelText} summary table`}
        description={`Net, ${taxLabelText} and total per rate, under the items`}
        tooltip={`Show the ${taxLabelText} summary table in the PDF`}
        isLast
      />
    </section>
  );
}

/**
 * The card's "Edit": the number column's heading and the summary table's headings and
 * total row, each a rename chip under its part's switch. The summary's Net, tax and Gross
 * headings are the items' amount headings, so their chips rename the same fields as item
 * 1's pencils and the two tables can't drift apart; only an empty heading differs, each
 * table printing its own default ("Net" here, "Net amount" over the items).
 */
function PdfOptionsDialog({ control, taxLabelText }: PdfOptionsCardProps) {
  const [isNumberColumnVisible, isSummaryVisible, language] = useWatch({
    control,
    name: [
      "items.0.invoiceItemNumberIsVisible",
      "vatTableSummaryIsVisible",
      "language",
    ],
  });

  return (
    <EditRowsDialog
      title={`Number column and ${taxLabelText} summary table`}
      tooltip={`Rename or hide the number column and ${taxLabelText} summary table`}
      triggerLabel="Edit"
    >
      <PdfOptionsDialogGroup
        control={control}
        name="items.0.invoiceItemNumberIsVisible"
        label="Number column"
        tooltip="Show the number column in the PDF"
        isVisible={isNumberColumnVisible ?? true}
      >
        <PdfOptionsDialogLabel name="Heading">
          <PdfLabelMenu control={control} target="itemNumber" />
        </PdfOptionsDialogLabel>
      </PdfOptionsDialogGroup>
      <PdfOptionsDialogGroup
        control={control}
        name="vatTableSummaryIsVisible"
        label={`${taxLabelText} summary table`}
        tooltip={`Show the ${taxLabelText} summary table in the PDF`}
        isVisible={isSummaryVisible ?? true}
        isLast
        note={
          <span>
            <strong className="font-semibold">Net</strong>,{" "}
            <strong className="font-semibold">{taxLabelText}</strong> and{" "}
            <strong className="font-semibold">Gross</strong> share their names
            with the items’ amount columns, so renaming one here renames it
            there too.
          </span>
        }
      >
        <PdfOptionsDialogLabel name="Rate column">
          <PdfLabelMenu
            control={control}
            target="vatSummaryRate"
            taxLabelText={taxLabelText}
          />
        </PdfOptionsDialogLabel>
        {SUMMARY_AMOUNT_COLUMNS.map((column) => {
          // what an empty heading prints, in the PDF's language ("Netto")
          const defaultLabel = getDefaultVatSummaryColumnLabel({
            invoiceData: { language, taxLabelText },
            column,
          });
          // the form's own name for it, in English like the dialog's other chips
          const uiLabel = getDefaultVatSummaryColumnLabel({
            invoiceData: { language: "en", taxLabelText },
            column,
          });

          return (
            <PdfOptionsDialogLabel key={column} name={`${uiLabel} column`}>
              <PdfLabelMenu
                control={control}
                target={column}
                taxLabelText={taxLabelText}
                uiLabel={uiLabel}
                defaultLabel={defaultLabel}
                testIdPrefix={`vatSummary${column[0].toUpperCase()}${column.slice(1)}`}
              />
            </PdfOptionsDialogLabel>
          );
        })}
        <PdfOptionsDialogLabel name="Total row">
          <PdfLabelMenu control={control} target="vatSummaryTotal" />
        </PdfOptionsDialogLabel>
      </PdfOptionsDialogGroup>
    </EditRowsDialog>
  );
}

/** One part of the PDF in the dialog: its name and switch, then its renamable labels. */
function PdfOptionsDialogGroup({
  control,
  name,
  label,
  tooltip,
  isVisible,
  isLast = false,
  note,
  children,
}: PdfOptionsDialogGroupProps) {
  const id = useId();

  return (
    <li
      className={cn(
        "flex flex-col pb-1.5",
        !isLast && "border-b border-slate-100",
      )}
    >
      <div className="flex min-h-10 items-center justify-between gap-3">
        <Label
          htmlFor={id}
          className="min-w-0 cursor-pointer font-medium [overflow-wrap:anywhere]"
        >
          {label}
        </Label>
        <PdfOptionSwitch
          control={control}
          name={name}
          id={id}
          tooltip={tooltip}
          inPdfLabelFor={label}
        />
      </div>
      {/* not faded with the labels: it still holds while the part is off, as the
          shared names print in the items table either way */}
      {note ? (
        <p className="mb-1 ms-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-[13px] leading-[18px] text-blue-900 [overflow-wrap:anywhere]">
          <Info
            className="mt-px size-4 shrink-0 text-blue-700"
            aria-hidden="true"
          />
          {note}
        </p>
      ) : null}
      {/* the labels stay editable while the part is off, faded like other hidden fields */}
      <div
        className={cn(
          "flex flex-col transition-opacity duration-150",
          !isVisible && "opacity-50",
        )}
      >
        {children}
      </div>
    </li>
  );
}

/** A renamable label of one part, named in the form's words beside its chip. */
function PdfOptionsDialogLabel({ name, children }: PdfOptionsDialogLabelProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3 ps-3">
      {/* wraps, so a long tax name ("VAT column" with a 50-letter tax label) can't
          push the chip out of the dialog */}
      <span className="min-w-0 flex-1 text-xs text-slate-500 [overflow-wrap:anywhere]">
        {name}
      </span>
      {/* capped, so a long renamed label can't squeeze "Rate column" into "colum-n" */}
      <span className="min-w-0 max-w-[65%]">{children}</span>
    </div>
  );
}

/** A whole-row switch: on a phone the row is the tap target, not just the small track. */
function PdfOptionRow({
  control,
  name,
  label,
  description,
  tooltip,
  isLast = false,
}: PdfOptionRowProps) {
  const id = useId();

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 py-2 max-md:min-h-[60px]",
        !isLast && "border-b border-slate-100",
      )}
    >
      {/* shrinks and wraps, so a long unbroken tax name can't push the switch out */}
      <Label
        htmlFor={id}
        className="flex min-w-0 cursor-pointer flex-col gap-0.5 [overflow-wrap:anywhere]"
      >
        <span className="font-medium">{label}</span>
        <span className="text-xs font-normal text-slate-500">
          {description}
        </span>
      </Label>
      <PdfOptionSwitch
        control={control}
        name={name}
        id={id}
        tooltip={tooltip}
      />
    </div>
  );
}

/**
 * The switch for one of the card's options, on the card and in its dialog alike, with a
 * tooltip saying what it shows. In the dialog it reads "In PDF" beside it, like the
 * totals rows' switches; hovering either the switch or that label opens the tooltip.
 */
function PdfOptionSwitch({
  control,
  name,
  id,
  tooltip,
  inPdfLabelFor,
}: PdfOptionSwitchProps) {
  const descriptionId = useId();

  return (
    <CustomTooltip
      trigger={
        <div className="inline-flex shrink-0 items-center gap-1.5">
          <PdfOptionSwitchControl
            control={control}
            name={name}
            id={id}
            descriptionId={descriptionId}
            // named by its part alone, not "… In PDF" as both labels would make it
            ariaLabel={inPdfLabelFor}
          />
          {inPdfLabelFor ? (
            <Label
              htmlFor={id}
              className="cursor-pointer whitespace-nowrap text-xs font-normal text-slate-600"
            >
              In PDF
            </Label>
          ) : null}
          {/* the tooltip describes the wrapper, which can't take focus, so the switch
              points at this copy of its text instead */}
          <span id={descriptionId} className="sr-only">
            {tooltip}
          </span>
        </div>
      }
      content={tooltip}
    />
  );
}

/** The switch itself, bound to its field and tracked on every toggle. */
function PdfOptionSwitchControl({
  control,
  name,
  id,
  ariaLabel,
  descriptionId,
}: PdfOptionSwitchControlProps) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { value, onChange, ...field } }) => {
        return (
          <Switch
            {...field}
            id={id}
            aria-label={ariaLabel}
            aria-describedby={descriptionId}
            className="shrink-0"
            checked={value}
            onCheckedChange={(checked) => {
              onChange(checked);
              trackEvent({
                event: PDF_OPTION_TOGGLE_EVENT[name],
                data: { is_visible: checked },
              });
            }}
            size="sm"
          />
        );
      }}
    />
  );
}

/** The event each invoice-wide switch reports a flip under. */
const PDF_OPTION_TOGGLE_EVENT = {
  "items.0.invoiceItemNumberIsVisible": "item_number_column_toggle",
  vatTableSummaryIsVisible: "vat_summary_table_toggle",
} as const satisfies Record<PdfOptionField, string>;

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
  /**
   * Holds the open item dialog with its unsaved edits, for the form that replaces this one
   * when the layout switches between phone and desktop (a tablet turned on its side).
   */
  openItemDialogRef?: RefObject<ItemDialogState | null>;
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

export interface ItemDialogState extends Required<OpenItemDialogArgs> {
  /** Counts openings, so each one mounts a dialog with a fresh draft. */
  openCount: number;
  isOpen: boolean;
  /** The invoice as the dialog opened, with a new item already in it. */
  initialDraft: InvoiceData;
  /** The fields' latest values, kept for a rebuilt form; `null` until the first edit. */
  unsavedDraft: InvoiceData | null;
}

interface ItemsOverviewProps {
  control: Control<InvoiceData>;
  itemCount: number;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
}

interface PdfOptionsCardProps {
  control: Control<InvoiceData>;
  taxLabelText: string;
}

interface PdfOptionRowProps {
  control: Control<InvoiceData>;
  name: PdfOptionField;
  label: string;
  description: string;
  /** Says what the switch shows, on hover or focus. */
  tooltip: string;
  /** Drops the divider under the last row. */
  isLast?: boolean;
}

interface PdfOptionsDialogGroupProps {
  control: Control<InvoiceData>;
  /** The switch that leaves the part out of the PDF. */
  name: PdfOptionField;
  /** The part's name, which also toggles its switch. */
  label: string;
  /** Says what the part's switch shows, on hover or focus. */
  tooltip: string;
  /** Whether the part prints, which fades its labels while it doesn't. */
  isVisible: boolean;
  /** Drops the divider under the last group. */
  isLast?: boolean;
  /** A note under the switch, on what renaming the part's labels also changes. */
  note?: React.ReactNode;
  /** The part's renamable labels, each a `PdfOptionsDialogLabel`. */
  children: React.ReactNode;
}

interface PdfOptionsDialogLabelProps {
  /** What the label is, in the form's words ("Heading", "Total row"). */
  name: string;
  /** Its rename chip. */
  children: React.ReactNode;
}

interface PdfOptionSwitchProps extends Omit<
  PdfOptionSwitchControlProps,
  "descriptionId"
> {
  /** Says what the switch shows, on hover or focus. */
  tooltip: string;
  /**
   * The part's name, to add an "In PDF" label after the switch as the dialogs' switches
   * have; the switch keeps this name, so the label doesn't join it.
   */
  inPdfLabelFor?: string;
}

interface PdfOptionSwitchControlProps {
  control: Control<InvoiceData>;
  name: PdfOptionField;
  /** Ties the switch to the visible label that names it. */
  id: string;
  /** Overrides the name the labels give it, where more than one points at it. */
  ariaLabel?: string;
  /** The element holding the tooltip's text, read out as the switch's description. */
  descriptionId?: string;
}

/** The summary's amount columns, in its order. */
const SUMMARY_AMOUNT_COLUMNS = [
  "net",
  "vat",
  "gross",
] as const satisfies readonly AmountColumn[];

/** The invoice-wide switches the "Show in PDF" card holds. */
type PdfOptionField =
  | "items.0.invoiceItemNumberIsVisible"
  | "vatTableSummaryIsVisible";
