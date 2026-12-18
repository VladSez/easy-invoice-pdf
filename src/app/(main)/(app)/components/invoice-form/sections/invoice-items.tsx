import { ChevronsDownUp, Copy, Info, Minus, Plus, Trash2 } from "lucide-react";
import { memo, useEffect, useId, useRef, useState } from "react";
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
  ErrorMessage,
  hiddenInPdfClassName,
  inputErrorClassName,
} from "@/app/(main)/(app)/components/invoice-form/common";
import { CollapsedInvoiceItem } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapsed-invoice-item";
import {
  DeleteInvoiceItemDialog,
  type ItemPendingDeletion,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/delete-invoice-item-dialog";
import { EditRowsDialog } from "@/app/(main)/(app)/components/invoice-form/sections/components/edit-rows-dialog";
import { ItemAmountsCard } from "@/app/(main)/(app)/components/invoice-form/sections/components/item-amounts-card";
import {
  ItemCustomColumns,
  useCustomColumns,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/item-custom-column-field";
import { ItemDiscountFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/item-discount-fields";
import { PdfColumnSwitch } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-column-switch";
import {
  PdfLabelMenu,
  getPdfLabelUiName,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
import {
  readCollapsedItemIndexes,
  saveCollapsedItemIndexes,
} from "@/app/(main)/(app)/utils/collapsed-items-storage";
import { getDefaultTaxLabel } from "@/app/(main)/(app)/utils/default-tax-label";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import {
  type AmountColumn,
  type FieldColumn,
  getDefaultVatSummaryColumnLabel,
} from "@/app/(main)/(app)/utils/item-column-labels";
import {
  type InvoiceData,
  type InvoiceItemData,
  type SupportedCurrencies,
  type SupportedLanguages,
  type SupportedNumberFormatLocale,
  MAX_INVOICE_ITEMS,
  MAX_ITEM_QUANTITY,
} from "@/app/schema";
import { Legend } from "@/components/legend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputHelperMessage } from "@/components/ui/input-helper-message";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CustomTooltip } from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";
import {
  getAmountInWords,
  getNumberFractionalPart,
} from "@/utils/invoice.utils";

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
  // keyed by the field array's ids, so an item stays folded when one above it is deleted,
  // and an added or duplicated item (a new id) starts open. The ids are made fresh on
  // load, so storage keeps positions, mapped back to ids here
  const [collapsedItemIds, setCollapsedItemIds] = useState<ReadonlySet<string>>(
    () => {
      return new Set(
        readCollapsedItemIndexes().flatMap((index) => {
          const fieldId = fields[index]?.id;

          return fieldId ? [fieldId] : [];
        }),
      );
    },
  );

  // positions shift when an item is added, duplicated or deleted, so they're saved
  // from the current list whenever it or the folded set changes
  useEffect(() => {
    saveCollapsedItemIndexes(
      fields.flatMap((field, index) => {
        return collapsedItemIds.has(field.id) ? [index] : [];
      }),
    );
  }, [fields, collapsedItemIds]);
  const hasReachedItemLimit = fields.length >= MAX_INVOICE_ITEMS;
  const canDeleteItems = fields.length > 1;
  const isAnyItemOpen = fields.some((field) => {
    return !collapsedItemIds.has(field.id);
  });

  // the toggle being clicked unmounts, so focus moves to its counterpart, which shares its id
  const toggleItem = ({ fieldId, isCollapsed }: ToggleItemArgs) => {
    setCollapsedItemIds((previous) => {
      const next = new Set(previous);

      if (isCollapsed) {
        next.add(fieldId);
      } else {
        next.delete(fieldId);
      }

      return next;
    });

    requestAnimationFrame(() => {
      document.getElementById(getItemToggleId(fieldId))?.focus();
    });
  };
  // the headings typed for the PDF also name the fields, so the form reads like the PDF
  const typedColumnLabels = useWatch({
    control,
    name: [
      "nameColumnLabel",
      "quantityColumnLabel",
      "unitColumnLabel",
      "unitPriceColumnLabel",
    ],
  });

  const fieldLabels = {
    name: typedColumnLabels[0],
    quantity: typedColumnLabels[1],
    unit: typedColumnLabels[2],
    unitPrice: typedColumnLabels[3],
  } satisfies Record<ItemFieldColumn, string | undefined>;

  const getFieldLabel = (column: ItemFieldColumn) => {
    return (
      fieldLabels[column]?.trim() ||
      getPdfLabelUiName({ target: column, taxLabelText })
    );
  };

  // item 1 renames the column, where its switch sits
  const getHeadingMenu = ({ column, isFirstItem }: GetHeadingMenuArgs) => {
    return isFirstItem ? (
      <PdfLabelMenu
        control={control}
        target={column}
        taxLabelText={taxLabelText}
      />
    ) : null;
  };

  const customColumns = useCustomColumns({
    control,
    getValues,
    setValue,
    clearErrors,
  });

  // the first item's switches show or hide a column for every item, so each item's field
  // is faded when its column is left out of the PDF
  const [
    isNameVisible,
    isAmountVisible,
    isUnitVisible,
    isNetPriceVisible,
    isVatVisible,
    isNetAmountVisible,
    isVatAmountVisible,
    isPreTaxAmountVisible,
  ] = useWatch({
    control,
    name: [
      "items.0.nameFieldIsVisible",
      "items.0.amountFieldIsVisible",
      "items.0.unitFieldIsVisible",
      "items.0.netPriceFieldIsVisible",
      "items.0.vatFieldIsVisible",
      "items.0.netAmountFieldIsVisible",
      "items.0.vatAmountFieldIsVisible",
      "items.0.preTaxAmountFieldIsVisible",
    ],
  });
  // most column switches exist on the default template only; the Stripe one prints them all
  const isDefaultTemplate = template === "default";

  const isNameHidden = isDefaultTemplate && !isNameVisible;

  const isAmountHidden = isDefaultTemplate && !isAmountVisible;

  const isUnitHidden = !isUnitVisible;

  const isNetPriceHidden = isDefaultTemplate && !isNetPriceVisible;

  const isVatHidden = !isVatVisible;

  const hiddenAmountColumns = {
    netAmount: isDefaultTemplate && !isNetAmountVisible,
    vatAmount: isDefaultTemplate && !isVatAmountVisible,
    preTaxAmount: isDefaultTemplate && !isPreTaxAmountVisible,
  };

  return (
    <>
      {/* with one item there is nothing to fold away */}
      {fields.length > 1 ? (
        <ItemsOverview
          control={control}
          itemCount={fields.length}
          currency={currency}
          numberFormatLocale={numberFormatLocale}
          template={template}
          isAnyItemOpen={isAnyItemOpen}
          onToggleAll={() => {
            setCollapsedItemIds(
              isAnyItemOpen
                ? new Set(
                    fields.map((field) => {
                      return field.id;
                    }),
                  )
                : new Set(),
            );
          }}
        />
      ) : null}

      {fields.map((field, index) => {
        const isFirstItem = index === 0;
        const itemNumber = index + 1;
        const itemErrors = errors.items?.[index];
        const toggleId = getItemToggleId(field.id);

        if (collapsedItemIds.has(field.id)) {
          return (
            <CollapsedInvoiceItem
              key={field.id}
              control={control}
              index={index}
              toggleId={toggleId}
              itemErrors={itemErrors}
              currency={currency}
              numberFormatLocale={numberFormatLocale}
              template={template}
              taxLabelText={taxLabelText}
              onExpand={() => {
                toggleItem({ fieldId: field.id, isCollapsed: false });
              }}
            />
          );
        }

        // every template prints the unit and tax columns, so their switches show on both
        const showColumnSwitches = isFirstItem;
        const showDefaultTemplateColumnSwitches =
          isFirstItem && isDefaultTemplate;

        return (
          <fieldset
            key={field.id}
            data-item-card={index}
            // a plain block: WebKit (Safari, and Chrome on iOS) lays out a flex fieldset's
            // legend wrong and breaks the top border around it, so the layout is inside.
            // min-w-0, as a fieldset is min-content wide by default: a long unbroken tax
            // name would otherwise widen the item past the form
            className="mb-4 min-w-0 rounded-xl border px-4 pb-4 pt-1 shadow-sm"
          >
            <Legend className="px-1 text-base font-semibold text-gray-900">
              Item {itemNumber}
            </Legend>

            <div className="flex flex-col gap-5">
              {/* a size container: in the narrow desktop column (about 210px at 1024 to
                  1440px) three labelled buttons don't fit, so Duplicate and Delete drop to
                  their icons there; their aria-labels already name them */}
              <div className="mb-1.5 mt-1.5 flex justify-end gap-2 [container-type:inline-size]">
                {/* a labelled button beside Duplicate and Delete, rather than a chevron on
                    the legend, so it reads as something that can be pressed */}
                <Button
                  id={toggleId}
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 border-gray-300 px-2.5 text-xs font-normal text-slate-700 shadow-none max-md:h-7 max-md:px-2"
                  aria-label={`Collapse Invoice Item ${itemNumber}`}
                  aria-expanded={true}
                  onClick={() => {
                    toggleItem({ fieldId: field.id, isCollapsed: true });
                  }}
                >
                  <ChevronsDownUp className="size-3.5" />
                  Collapse
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 border-gray-300 px-2.5 text-xs font-normal text-slate-700 shadow-none max-md:h-7 max-md:px-2"
                  disabled={hasReachedItemLimit}
                  aria-label={`Duplicate Invoice Item ${itemNumber}`}
                  onClick={() => {
                    // no focus: focusing the copy's first field scrolls to it and, on a
                    // phone, opens the keyboard, which pushed the page far past the copy
                    insert(index + 1, getValues(`items.${index}`), {
                      shouldFocus: false,
                    });
                    trackEvent({ event: "duplicate_invoice_item" });

                    // bring the copy to the top of the form's scroll box, so it's in view
                    requestAnimationFrame(() => {
                      scrollItemCardIntoView(index + 1);
                    });
                  }}
                >
                  <Copy className="size-3.5" />
                  <span className="hidden [@container(min-width:18rem)]:inline">
                    Duplicate
                  </span>
                </Button>
                {canDeleteItems ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 border-red-200 px-2.5 text-xs font-normal text-red-700 shadow-none hover:border-red-300 hover:bg-red-50 hover:text-red-700 max-md:h-7 max-md:px-2"
                    aria-label={`Delete Invoice Item ${itemNumber}`}
                    onClick={(event) => {
                      // Radix returns focus to its `Trigger` on close, and this dialog is
                      // controlled rather than triggered, so remember the button ourselves.
                      deleteTriggerRef.current = event.currentTarget;

                      // Read the name from the form rather than from the parent's debounced
                      // copy of it, so the dialog names what the user is actually looking at.
                      setItemPendingDeletion({
                        index,
                        name: getValues(`items.${index}.name`),
                      });
                    }}
                  >
                    <Trash2 className="size-3.5" />
                    <span className="hidden [@container(min-width:18rem)]:inline">
                      Delete
                    </span>
                  </Button>
                ) : null}
              </div>

              {/* Name */}
              <div className={hiddenInPdfClassName(isNameHidden)}>
                <FieldHeader
                  htmlFor={`itemName${index}`}
                  label={getFieldLabel("name")}
                  headingMenu={getHeadingMenu({ column: "name", isFirstItem })}
                  columnSwitch={
                    showDefaultTemplateColumnSwitches ? (
                      <PdfColumnSwitch
                        control={control}
                        column="nameFieldIsVisible"
                        ariaLabel={`Show the 'Name of Goods/Service' Column in the PDF for item ${itemNumber}`}
                        tooltip="Show the 'Name of Goods/Service' Column in the PDF"
                      />
                    ) : null
                  }
                />
                <Controller
                  name={`items.${index}.name`}
                  control={control}
                  render={({ field }) => {
                    return (
                      <Textarea
                        {...field}
                        rows={2}
                        id={`itemName${index}`}
                        className={inputErrorClassName(!!itemErrors?.name)}
                      />
                    );
                  }}
                />
                {itemErrors?.name ? (
                  <ErrorMessage>{itemErrors.name.message}</ErrorMessage>
                ) : null}
              </div>

              {/* Quantity */}
              <div className={hiddenInPdfClassName(isAmountHidden)}>
                <FieldHeader
                  htmlFor={`itemAmount${index}`}
                  label={getFieldLabel("quantity")}
                  headingMenu={getHeadingMenu({
                    column: "quantity",
                    isFirstItem,
                  })}
                  columnSwitch={
                    showDefaultTemplateColumnSwitches ? (
                      <PdfColumnSwitch
                        control={control}
                        column="amountFieldIsVisible"
                        ariaLabel={`Show the 'Amount' Column in the PDF for item ${itemNumber}`}
                        tooltip='Show the "Amount" Column in the PDF'
                      />
                    ) : null
                  }
                />
                <QuantityStepper
                  control={control}
                  index={index}
                  hasError={!!itemErrors?.amount}
                />
                {itemErrors?.amount ? (
                  <ErrorMessage>{itemErrors.amount.message}</ErrorMessage>
                ) : null}
              </div>

              {/* Unit, with one-tap common units under it */}
              <div className="flex flex-col gap-2">
                <div className={hiddenInPdfClassName(isUnitHidden)}>
                  <FieldHeader
                    htmlFor={`itemUnit${index}`}
                    label={getFieldLabel("unit")}
                    headingMenu={getHeadingMenu({
                      column: "unit",
                      isFirstItem,
                    })}
                    columnSwitch={
                      showColumnSwitches ? (
                        <PdfColumnSwitch
                          control={control}
                          column="unitFieldIsVisible"
                          ariaLabel={`Show the 'Unit' Column in the PDF for item ${itemNumber}`}
                          tooltip='Show the "Unit" Column in the PDF'
                        />
                      ) : null
                    }
                  />
                  <Controller
                    name={`items.${index}.unit`}
                    control={control}
                    render={({ field }) => {
                      return (
                        <Input
                          {...field}
                          id={`itemUnit${index}`}
                          type="text"
                          placeholder="e.g. hours"
                          className={cn(
                            "h-9 max-md:text-base",
                            inputErrorClassName(!!itemErrors?.unit),
                          )}
                        />
                      );
                    }}
                  />
                  {itemErrors?.unit ? (
                    <ErrorMessage>{itemErrors.unit.message}</ErrorMessage>
                  ) : null}
                </div>

                <UnitChips
                  control={control}
                  index={index}
                  setValue={setValue}
                  hasError={!!itemErrors?.unit}
                />
              </div>

              {/* Unit price */}
              <div className={hiddenInPdfClassName(isNetPriceHidden)}>
                <FieldHeader
                  htmlFor={`itemNetPrice${index}`}
                  label={getFieldLabel("unitPrice")}
                  headingMenu={getHeadingMenu({
                    column: "unitPrice",
                    isFirstItem,
                  })}
                  columnSwitch={
                    showDefaultTemplateColumnSwitches ? (
                      <PdfColumnSwitch
                        control={control}
                        column="netPriceFieldIsVisible"
                        ariaLabel={`Show the 'Net Price' Column in the PDF for item ${itemNumber}`}
                        tooltip='Show the "Net Price" Column in the PDF'
                      />
                    ) : null
                  }
                />
                <Controller
                  name={`items.${index}.netPrice`}
                  control={control}
                  render={({ field }) => {
                    return (
                      <>
                        <MoneyInput
                          {...field}
                          id={`itemNetPrice${index}`}
                          currency={currency}
                          type="number"
                          step="0.01"
                          min="0"
                          className={cn(
                            "h-9 w-full max-md:text-base",
                            inputErrorClassName(!!itemErrors?.netPrice),
                          )}
                          dataTestId={`itemNetPrice${index}`}
                        />
                        {itemErrors?.netPrice ? null : (
                          <UnitPricePreview
                            value={field.value}
                            currency={currency}
                            numberFormatLocale={numberFormatLocale}
                            template={template}
                            language={language}
                          />
                        )}
                      </>
                    );
                  }}
                />
                {itemErrors?.netPrice ? (
                  <ErrorMessage>{itemErrors.netPrice.message}</ErrorMessage>
                ) : null}
              </div>

              {/* Tax settings: the shared label on the first item, then this item's rate.
                One field per row under fixed labels, so a long tax name can't push
                the fields out of line */}
              <div
                role="group"
                aria-labelledby={`itemTaxSettings${index}`}
                className="flex flex-col gap-3"
              >
                <span
                  id={`itemTaxSettings${index}`}
                  className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                >
                  Tax settings
                </span>

                {isFirstItem ? (
                  <Controller
                    name="taxLabelText"
                    control={control}
                    render={({ field }) => {
                      // the language's own name for the tax, which a language change
                      // also sets: "VAT", "MwSt.", "TVA", ...
                      const defaultTaxLabel = getDefaultTaxLabel(language);
                      const isDefault =
                        (field.value ?? "").trim() === defaultTaxLabel;

                      return (
                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <Label htmlFor="taxLabelText">Label</Label>
                            {isDefault ? null : (
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange(defaultTaxLabel);

                                  // the button goes once the label is back to the
                                  // default, so focus moves to the field
                                  document
                                    .getElementById("taxLabelText")
                                    ?.focus();
                                }}
                                className="rounded text-xs text-slate-500 underline underline-offset-2 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                                data-testid="resetTaxLabelButton"
                              >
                                Reset to “{defaultTaxLabel}”
                              </button>
                            )}
                          </div>
                          <Input
                            {...field}
                            type="text"
                            id="taxLabelText"
                            // the visible "Label" means little out of context
                            aria-label="Tax label"
                            placeholder="e.g. VAT, GST, Sales Tax"
                            className={cn(
                              "h-9 max-md:text-base",
                              inputErrorClassName(!!errors.taxLabelText),
                            )}
                          />
                          {errors.taxLabelText ? (
                            <ErrorMessage>
                              {errors.taxLabelText.message}
                            </ErrorMessage>
                          ) : null}
                        </div>
                      );
                    }}
                  />
                ) : null}

                <div
                  className={cn(
                    "flex flex-col gap-2",
                    hiddenInPdfClassName(isVatHidden),
                  )}
                  data-testid={`itemVat${index}`}
                >
                  <div>
                    {/* The switch hides only the rate column, so it sits on the rate: the
                      label still names the amount column and the summary table. Later items
                      have no label field above, so their rate names the tax. */}
                    <FieldHeader
                      htmlFor={`itemVat${index}`}
                      label={isFirstItem ? "Rate" : `${taxLabelText} rate`}
                      columnSwitch={
                        showColumnSwitches ? (
                          <PdfColumnSwitch
                            control={control}
                            column="vatFieldIsVisible"
                            ariaLabel={`Show the '${taxLabelText}' Column in the PDF for item ${itemNumber}`}
                            tooltip={`Show the "${taxLabelText}" rate column in the PDF`}
                          />
                        ) : null
                      }
                    />
                    <TaxRateInput
                      control={control}
                      index={index}
                      taxLabelText={taxLabelText}
                      hasError={!!itemErrors?.vat}
                    />
                  </div>
                  <TaxRateChips
                    control={control}
                    index={index}
                    setValue={setValue}
                    hasError={!!itemErrors?.vat}
                  />
                  {itemErrors?.vat ? (
                    <ErrorMessage>{itemErrors.vat.message}</ErrorMessage>
                  ) : null}
                </div>

                {isFirstItem && !itemErrors?.vat && !errors.taxLabelText ? (
                  <InputHelperMessage>
                    The label is shared by every item, the amount columns and
                    the summary table. The rate takes 0–100 or text such as NP.
                  </InputHelperMessage>
                ) : null}
              </div>

              {/* optional extras: pills that share a row while closed, cards once open */}
              <div className="flex flex-wrap gap-2">
                <ItemDiscountFields
                  control={control}
                  index={index}
                  errors={errors}
                  currency={currency}
                  getValues={getValues}
                  setValue={setValue}
                />
                <ItemCustomColumns
                  control={control}
                  index={index}
                  errors={errors}
                  getValues={getValues}
                  setValue={setValue}
                  customColumns={customColumns}
                />
              </div>

              <ItemAmountsCard
                control={control}
                index={index}
                currency={currency}
                template={template}
                numberFormatLocale={numberFormatLocale}
                taxLabelText={taxLabelText}
                showColumnSwitches={showDefaultTemplateColumnSwitches}
                hiddenColumns={hiddenAmountColumns}
                isDiscountValueInvalid={!!itemErrors?.discountValue}
              />
              {/* the Stripe template heads quantity times unit price "Amount", a column
                  the card above has no row for */}
              {isFirstItem && !isDefaultTemplate ? (
                <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500">
                  <span className="shrink-0">Amount column in the PDF</span>
                  <PdfLabelMenu control={control} target="stripeAmount" />
                </div>
              ) : null}
            </div>
          </fieldset>
        );
      })}

      <CustomTooltip
        trigger={
          <Button
            ref={addItemButtonRef}
            onClick={() => {
              append(NEW_INVOICE_ITEM);

              trackEvent({ event: "add_invoice_item" });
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
      {isDefaultTemplate ? (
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

/**
 * The count and gross total of every item, with the button that folds or opens them all:
 * a long list collapses to one line per item in one click.
 */
function ItemsOverview({
  control,
  itemCount,
  currency,
  numberFormatLocale,
  template,
  isAnyItemOpen,
  onToggleAll,
}: ItemsOverviewProps) {
  const items = useWatch({ control, name: "items" });

  const grossTotal = items.reduce((sum, item) => {
    // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- amounts can come back as strings at runtime, the schema type says number
    return sum + (Number(item.preTaxAmount) || 0);
  }, 0);

  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <p className="text-sm tabular-nums text-slate-600">
        {itemCount} items ·{" "}
        {formatMoneyForTemplate({
          amount: grossTotal,
          currency,
          numberFormatLocale,
          template,
        })}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onToggleAll}
        className="relative h-8 shrink-0 border-gray-300 px-2.5 text-[13px] font-normal text-slate-700 shadow-none after:absolute after:-inset-y-1.5 after:inset-x-0"
      >
        {isAnyItemOpen ? "Collapse all" : "Expand all"}
      </Button>
    </div>
  );
}

/** The id both of an item's toggles share: the open card's legend and the folded card. */
function getItemToggleId(fieldId: string) {
  return `invoice-item-toggle-${fieldId}`;
}

/** A field's label, with its "In PDF" switch on the right when it has one. */
function FieldHeader({
  htmlFor,
  label,
  headingMenu,
  columnSwitch,
}: FieldHeaderProps) {
  return (
    <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
      {/* a header that runs out of room truncates rather than wrapping under its
          switch and pushing the input out of line with its neighbour. With a heading
          menu, its button shows the name and the label stays for screen readers */}
      <Label
        htmlFor={htmlFor}
        className={headingMenu ? "sr-only" : "min-w-0 truncate"}
      >
        {label}
      </Label>
      {headingMenu}
      {columnSwitch}
    </div>
  );
}

/**
 * The quantity, with − and + joined to either end. Standard buttons and a standard
 * input rather than one clipped box, so the buttons press like every other button and
 * the field focuses like every other field. They step by one and keep any fraction the user typed (1.5 becomes 2.5), never
 * going below zero.
 */
function QuantityStepper({ control, index, hasError }: QuantityStepperProps) {
  return (
    <Controller
      name={`items.${index}.amount`}
      control={control}
      render={({ field }) => {
        // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- `<Input type="number">` gives back a string at runtime, the schema type says number
        const quantity = Number(field.value) || 0;

        const stepBy = (delta: number) => {
          // rounded so 0.1 + 1 stays 1.1 rather than picking up float noise
          field.onChange(
            Math.max(0, Math.round((quantity + delta) * 1000) / 1000),
          );
        };

        return (
          // one joined control: the buttons overlap the field's border by 1px, so no
          // double lines, and whichever piece has focus rises above its neighbours
          <div className="flex">
            <Button
              variant="outline"
              size="icon"
              aria-label={`Decrease quantity of item ${index + 1}`}
              disabled={quantity <= 0}
              onClick={() => {
                stepBy(-1);
              }}
              className={cn(STEP_BUTTON_CLASS_NAME, "rounded-e-none")}
            >
              <Minus className="size-4" />
            </Button>
            <Input
              {...field}
              id={`itemAmount${index}`}
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              className={cn(
                "relative -mx-px h-9 rounded-none text-center tabular-nums [appearance:textfield] focus-visible:z-10 max-md:text-base [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                inputErrorClassName(hasError),
              )}
            />
            <Button
              variant="outline"
              size="icon"
              aria-label={`Increase quantity of item ${index + 1}`}
              // a step past the limit would write a quantity the schema rejects, and the
              // totals would stop updating until it was fixed by hand
              disabled={quantity + 1 > MAX_ITEM_QUANTITY}
              onClick={() => {
                stepBy(1);
              }}
              className={cn(STEP_BUTTON_CLASS_NAME, "rounded-s-none")}
            >
              <Plus className="size-4" />
            </Button>
          </div>
        );
      }}
    />
  );
}

/** One-tap units under the unit field; picking one fills it in. */
function UnitChips({ control, index, setValue, hasError }: UnitChipsProps) {
  const unit = useWatch({ control, name: `items.${index}.unit` });

  return (
    <div
      role="group"
      aria-label={`Common units for item ${index + 1}`}
      className="flex flex-wrap items-center gap-1.5"
    >
      {COMMON_UNITS.map((commonUnit) => {
        const isSelected = unit === commonUnit;

        return (
          <button
            key={commonUnit}
            type="button"
            aria-pressed={isSelected}
            onClick={() => {
              setValue(`items.${index}.unit`, commonUnit, {
                shouldDirty: true,
                // validate only to clear an error the old value left behind
                shouldValidate: hasError,
              });
            }}
            className={cn(
              "h-[26px] rounded-full px-2.5 text-xs transition-[background-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] max-md:h-9 max-md:px-2.5 max-md:text-sm",
              isSelected
                ? "bg-slate-900 text-white"
                : "bg-slate-50 text-slate-800 shadow-[inset_0_0_0_1px_theme(colors.slate.200)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-slate-950 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[inset_0_0_0_1px_theme(colors.slate.300)]",
            )}
          >
            {commonUnit}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The item's tax rate. It also takes text (NP, OO), so the % suffix shows only while the
 * value reads as a number.
 */
function TaxRateInput({
  control,
  index,
  taxLabelText,
  hasError,
}: TaxRateInputProps) {
  return (
    <Controller
      name={`items.${index}.vat`}
      control={control}
      render={({ field }) => {
        const value = String(field.value ?? "").trim();

        const isNumeric = value !== "" && !Number.isNaN(Number(value));

        return (
          <div className="relative">
            <Input
              {...field}
              id={`itemVat${index}`}
              // names the tax even where the visible label just says "Rate"
              aria-label={`${taxLabelText} rate`}
              type="text"
              // a full keyboard, not a decimal pad: the rate can be any text (NP, OO, ...),
              // and iOS's decimal pad has no letters. The chips below cover the common
              // numbers in one tap.
              inputMode="text"
              placeholder="e.g. 23 or NP"
              className={cn(
                "h-9 tabular-nums max-md:text-base",
                isNumeric && "pe-8",
                inputErrorClassName(hasError),
              )}
            />
            {isNumeric ? (
              <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-3 text-sm text-slate-500">
                %
              </span>
            ) : null}
          </div>
        );
      }}
    />
  );
}

/**
 * One-tap common rates under the rate field. Typing still takes any value, and a chip
 * shows as picked whenever the field holds its value, typed or tapped.
 */
function TaxRateChips({
  control,
  index,
  setValue,
  hasError,
}: TaxRateChipsProps) {
  const rate = useWatch({ control, name: `items.${index}.vat` });

  const current = String(rate ?? "")
    .trim()
    .toUpperCase();

  return (
    <div
      role="group"
      aria-label={`Common rates for item ${index + 1}`}
      className="flex flex-wrap items-center gap-1.5"
    >
      {COMMON_TAX_RATES.map((commonRate) => {
        const isSelected =
          typeof commonRate.value === "number"
            ? current !== "" && Number(current) === commonRate.value
            : current === commonRate.value;

        return (
          <button
            key={commonRate.label}
            type="button"
            aria-pressed={isSelected}
            onClick={() => {
              setValue(`items.${index}.vat`, commonRate.value, {
                shouldDirty: true,
                // validate only to clear an error the old value left behind
                shouldValidate: hasError,
              });
            }}
            className={cn(
              "h-[26px] rounded-full px-2.5 text-xs tabular-nums transition-[background-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] max-md:h-9 max-md:px-2.5 max-md:text-sm",
              isSelected
                ? "bg-slate-900 text-white"
                : "bg-slate-50 text-slate-800 shadow-[inset_0_0_0_1px_theme(colors.slate.200)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-slate-950 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[inset_0_0_0_1px_theme(colors.slate.300)]",
            )}
          >
            {commonRate.label}
          </button>
        );
      })}
    </div>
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

/** The − and + at either end of the quantity: as tall as the field, bordered like it. */
const STEP_BUTTON_CLASS_NAME =
  "relative size-9 shrink-0 border-gray-300 bg-slate-50 text-slate-700 shadow-sm shadow-black/5 hover:bg-slate-100 focus-visible:z-10";

const COMMON_TAX_RATES = [
  { label: "NP", value: "NP" },
  { label: "0%", value: 0 },
  { label: "5%", value: 5 },
  { label: "8%", value: 8 },
  { label: "23%", value: 23 },
] as const satisfies ReadonlyArray<{
  label: string;
  value: InvoiceItemData["vat"];
}>;

/** The event each invoice-wide switch reports a flip under. */
const PDF_OPTION_TOGGLE_EVENT = {
  "items.0.invoiceItemNumberIsVisible": "item_number_column_toggle",
  vatTableSummaryIsVisible: "vat_summary_table_toggle",
} as const satisfies Record<PdfOptionField, string>;

const COMMON_UNITS = ["service", "hours", "days", "pcs"] as const;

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

/**
 * The unit price as the PDF writes it, and in words, under the field (as on `main`): a
 * number input shows long prices ungrouped, so this is where they're easy to check.
 */
function UnitPricePreview({
  value,
  currency,
  numberFormatLocale,
  template,
  language,
}: UnitPricePreviewProps) {
  // a number input gives back a string while typing
  const amount = Number(value) || 0;

  return (
    <InputHelperMessage>
      Preview:{" "}
      {formatMoneyForTemplate({
        amount,
        currency,
        numberFormatLocale,
        template,
      })}{" "}
      ({getAmountInWords({ amount, language })} {currency}{" "}
      {getNumberFractionalPart(amount)}/100)
    </InputHelperMessage>
  );
}

/** Space kept above an item card scrolled to the top, for the legend on its border. */
const ITEM_CARD_SCROLL_GAP = 12;

/**
 * Scrolls an item card to just below the top of whatever scrolls it: the form's own box
 * on phones, its column on desktop. Only that box moves, so the page header and the phone
 * dock stay where they are.
 */
function scrollItemCardIntoView(index: number) {
  const card = document.querySelector<HTMLElement>(
    `[data-item-card="${index}"]`,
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

interface UnitPricePreviewProps {
  /** The field's value: a number, or the string a number input gives back. */
  value: unknown;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
  language: SupportedLanguages;
}

interface ToggleItemArgs {
  /** The field array's id for the item, which outlives index changes. */
  fieldId: string;
  /** Whether the item ends up folded. */
  isCollapsed: boolean;
}

interface ItemsOverviewProps {
  control: Control<InvoiceData>;
  itemCount: number;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
  /** Whether at least one item is open, which makes the button "Collapse all". */
  isAnyItemOpen: boolean;
  onToggleAll: () => void;
}

interface FieldHeaderProps {
  htmlFor: string;
  label: string;
  /** The pencil that renames the column in the PDF, on the first item only. */
  headingMenu?: React.ReactNode;
  /** The field's "In PDF" switch, on the first item only. */
  columnSwitch?: React.ReactNode;
}

interface QuantityStepperProps {
  control: Control<InvoiceData>;
  /** Position of the item in the `items` field array. */
  index: number;
  hasError: boolean;
}

interface UnitChipsProps {
  control: Control<InvoiceData>;
  /** Position of the item in the `items` field array. */
  index: number;
  setValue: UseFormSetValue<InvoiceData>;
  /** The unit field shows an error, which picking a chip should clear. */
  hasError: boolean;
}

interface TaxRateInputProps {
  control: Control<InvoiceData>;
  /** Position of the item in the `items` field array. */
  index: number;
  /** The invoice's tax name, for the field's accessible name ("VAT rate"). */
  taxLabelText: string;
  hasError: boolean;
}

interface TaxRateChipsProps {
  control: Control<InvoiceData>;
  /** Position of the item in the `items` field array. */
  index: number;
  setValue: UseFormSetValue<InvoiceData>;
  /** The rate field shows an error, which picking a chip should clear. */
  hasError: boolean;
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

interface GetHeadingMenuArgs {
  /** Which column the menu renames. */
  column: FieldColumn;
  /** Only item 1 renames columns. */
  isFirstItem: boolean;
}

/** The columns an item's own form fields fill; the Stripe "Amount" has no field. */
type ItemFieldColumn = Exclude<FieldColumn, "stripeAmount">;
