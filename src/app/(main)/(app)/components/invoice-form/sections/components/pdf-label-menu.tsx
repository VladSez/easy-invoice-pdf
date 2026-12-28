import { PencilIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import {
  type Control,
  Controller,
  type ControllerRenderProps,
  type FieldValues,
  type Path,
  useWatch,
} from "react-hook-form";

import { INVOICE_PDF_TRANSLATIONS } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import { getDefaultTaxLabel } from "@/app/(main)/(app)/utils/default-tax-label";
import {
  ITEM_COLUMN_LABEL_FIELDS,
  type ItemColumn,
  getDefaultItemColumnLabel,
  isAmountColumn,
} from "@/app/(main)/(app)/utils/item-column-labels";
import {
  PDF_LABEL_EVENTS,
  getPdfLabelChangeEvent,
} from "@/app/(main)/(app)/utils/pdf-label-analytics";
import {
  PDF_LABEL_TEXT_FIELDS,
  type PdfLabel,
  getDefaultPdfLabel,
} from "@/app/(main)/(app)/utils/pdf-labels";
import { type InvoiceData, MAX_PDF_LABEL_LENGTH } from "@/app/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsPhoneWidth } from "@/hooks/use-media-query";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

/**
 * A label in the form that names something the PDF prints, with an always-visible pencil
 * that opens a small menu for its wording in the PDF: an items table column on any item
 * (name, quantity, unit, unit price, or one of the amounts in the amounts card), the
 * total, or the payment due date. Any "In PDF" switch stays beside it: hiding is the
 * common action, renaming the rare one.
 *
 * On a phone the menu is a centered dialog, like the seller and buyer ones, rather than a
 * popover: the field takes focus as it opens, and a popover pinned under the label sits
 * on the sticky bottom bar and ends up behind the keyboard.
 *
 * On desktop a short tooltip says what the pencil does, since it could as well read as
 * "edit the amount". Phones get none: there is no hover, and the dialog's title says it.
 *
 * An empty heading prints the invoice language's own, so the menu shows that default as
 * the placeholder and in the help line.
 */
export function PdfLabelMenu({
  control,
  target,
  taxLabelText = "VAT",
  uiLabel,
  defaultLabel: defaultLabelFromProps,
  testIdPrefix,
  note,
  className,
}: PdfLabelMenuProps) {
  const [language, template] = useWatch({
    control,
    name: ["language", "template"],
  });

  const defaultLabel =
    defaultLabelFromProps ??
    (isPdfLabel(target)
      ? getDefaultPdfLabel({
          invoiceData: { language, template, taxLabelText },
          label: target,
        })
      : getDefaultItemColumnLabel({
          invoiceData: { language, template, taxLabelText },
          column: target,
        }));

  return (
    <Controller
      name={PDF_LABEL_FIELDS[target]}
      control={control}
      render={({ field }) => {
        return (
          <PdfLabelChipMenu
            field={toLabelField(field)}
            uiLabel={uiLabel ?? getPdfLabelUiName({ target, taxLabelText })}
            defaultLabel={defaultLabel}
            // the VAT summary's amount chips share their field with the items table,
            // where an empty field prints another default ("Net amount" for "Net"), so
            // picking "Net" saves "Net" and both tables say it
            storesDefaultAsTyped={defaultLabelFromProps !== undefined}
            noun={getNoun(target)}
            dialogDescription={getDialogDescription(target)}
            // suggestions are English words, so only an English invoice gets them
            suggestions={
              language === "en"
                ? getEnglishSuggestions({ target, defaultLabel, taxLabelText })
                : []
            }
            testIdPrefix={testIdPrefix ?? target}
            analyticsTarget={target}
            note={note}
            language={language}
            className={className}
          />
        );
      }}
    />
  );
}

/**
 * The same chip and menu for the invoice's tax label ("VAT", "GST", ...), which names the
 * tax everywhere the PDF prints it. The label can't be empty, so the menu keeps its own
 * draft: emptying the field stores the language's default ("VAT", "MwSt.", ...) while the
 * field stays empty, as every other label's does, and the chip shows that default.
 */
export function TaxLabelMenu({
  control,
  chipSuffix,
  testIdPrefix = "taxLabel",
  note,
  className,
}: TaxLabelMenuProps) {
  const [language, taxLabelText] = useWatch({
    control,
    name: ["language", "taxLabelText"],
  });
  const defaultLabel = getDefaultTaxLabel(language);
  const toDraft = (label: string) => {
    return label.trim() === defaultLabel ? "" : label;
  };

  const [draft, setDraft] = useState(() => {
    return toDraft(taxLabelText);
  });
  // the label and default the draft last stood for. The label also changes outside this
  // menu, in the one on the invoice's items or totals and with the language, so the draft starts over only when one of them moves on. Comparing
  // the draft with the label instead never settles for an empty or padded label.
  const [synced, setSynced] = useState({ label: taxLabelText, defaultLabel });
  if (synced.label !== taxLabelText || synced.defaultLabel !== defaultLabel) {
    setSynced({ label: taxLabelText, defaultLabel });
    setDraft(toDraft(taxLabelText));
  }

  return (
    <Controller
      name="taxLabelText"
      control={control}
      render={({ field }) => {
        return (
          <PdfLabelChipMenu
            field={{
              name: field.name,
              onBlur: field.onBlur,
              onChange: (value: string) => {
                const label = value.trim() === "" ? defaultLabel : value;

                setDraft(value);
                // the menu's own write isn't a change from outside, so it keeps the draft
                setSynced({ label, defaultLabel });
                field.onChange(label);
              },
              value: draft,
            }}
            uiLabel={defaultLabel}
            defaultLabel={defaultLabel}
            noun="label"
            dialogDescription="Names the tax everywhere the PDF prints it: the totals, the items table and the tax summary."
            // suggestions are English words, so only an English invoice gets them
            suggestions={
              language === "en"
                ? withoutCaseDuplicates([
                    defaultLabel,
                    ...TAX_LABEL_SUGGESTIONS,
                  ])
                : []
            }
            chipSuffix={chipSuffix}
            testIdPrefix={testIdPrefix}
            analyticsTarget="taxLabel"
            note={note}
            language={language}
            // the schema's limit for the tax label, shorter than other labels'
            maxLength={50}
            className={className}
          />
        );
      }}
    />
  );
}

/**
 * The same chip and menu for the label the PDF prints before one of the seller's or
 * buyer's details: the email ("Email") or one of the seller's bank details ("Account
 * Number", "SWIFT/BIC number"). The label belongs to the seller or buyer, so the menu is
 * bound to whichever form holds them: the invoice form, or the seller or buyer dialog's
 * own. Empty prints the PDF language's label.
 */
export function ContactDetailLabelMenu<T extends FieldValues>({
  control,
  name,
  party,
  detail,
  language,
  testIdPrefix,
}: ContactDetailLabelMenuProps<T>) {
  const t = INVOICE_PDF_TRANSLATIONS[language];
  const defaultLabel = detail === "email" ? t[party].email : t.seller[detail];

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        return (
          <PdfLabelChipMenu
            field={toLabelField(field)}
            uiLabel={CONTACT_DETAIL_UI_NAMES[detail]}
            defaultLabel={defaultLabel}
            noun="label"
            dialogDescription={`Its label before the ${party}\u2019s ${CONTACT_DETAIL_DESCRIPTION_NOUNS[detail]} in the PDF.`}
            // suggestions are English words, so only an English invoice gets them
            suggestions={
              language === "en"
                ? withoutCaseDuplicates([
                    defaultLabel,
                    ...CONTACT_DETAIL_SUGGESTIONS[detail],
                  ])
                : []
            }
            testIdPrefix={testIdPrefix}
            // the bank details are the seller's alone, so only the email names its party
            analyticsTarget={detail === "email" ? `${party}Email` : detail}
            language={language}
          />
        );
      }}
    />
  );
}

/**
 * The chip and its menu, bound to one text field: an outlined chip showing the label with
 * a pencil, opening a popover on desktop and a dialog on a phone.
 */
function PdfLabelChipMenu({
  field,
  uiLabel,
  defaultLabel,
  storesDefaultAsTyped = false,
  noun,
  dialogDescription,
  suggestions,
  chipSuffix,
  testIdPrefix,
  analyticsTarget,
  language,
  maxLength = MAX_PDF_LABEL_LENGTH,
  note,
  className,
}: PdfLabelChipMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  // the label as the menu found it, so closing reports only a real change
  const labelAtOpenRef = useRef("");

  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  // closing the menu hands focus back to the button, which would pop the tooltip up
  // over the label the user just renamed; it waits until the pointer or focus leaves
  const isTooltipSuppressedRef = useRef(false);

  const isPhone = useIsPhoneWidth() ?? false;

  const setMenuOpen = (nextOpen: boolean) => {
    if (nextOpen === isOpen) return;

    setIsOpen(nextOpen);

    if (nextOpen) {
      labelAtOpenRef.current = field.value;
      trackEvent({
        event: PDF_LABEL_EVENTS.opened,
        data: {
          label_target: analyticsTarget,
          invoice_language: language,
          device: isPhone ? "phone" : "desktop",
          is_renamed: field.value.trim() !== "",
        },
      });

      return;
    }

    // Done, Enter, Escape and a click outside all close the menu, so the change is
    // reported here rather than on each of them
    const change = getPdfLabelChangeEvent({
      target: analyticsTarget,
      labelAtOpen: labelAtOpenRef.current,
      labelAtClose: field.value,
      suggestions,
      language,
      isPhone,
    });

    if (change) trackEvent(change);
  };

  const trimmedLabel = field.value.trim();
  const isRenamed = trimmedLabel !== "";
  const label = isRenamed ? trimmedLabel : uiLabel;
  const shownLabel = chipSuffix ? `${label} ${chipSuffix}` : label;

  const triggerButton = (
    // an outlined chip, so the label reads as a control; a renamed label turns indigo so
    // it stands out from the ones still printing the template's wording. The hover tint
    // waits a beat, so sweeping the pointer across a row of chips doesn't flash them;
    // the press scale doesn't wait
    <button
      type="button"
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-[11px] border px-2.5 py-0.5 text-left text-xs leading-4 [transition:background-color_150ms_ease-out,border-color_150ms_ease-out,color_150ms_ease-out,box-shadow_150ms_ease-out,transform_150ms_ease-out] hover:[transition-delay:60ms,60ms,60ms,0ms,0ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] data-[state=open]:border-indigo-300 data-[state=open]:ring-[3px] data-[state=open]:ring-indigo-100",
        isRenamed
          ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-100 hover:text-indigo-800"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 data-[state=open]:text-slate-950",
        className,
      )}
      aria-label={`Rename the '${shownLabel}' ${noun} in the PDF`}
      data-testid={`${testIdPrefix}PdfLabelButton`}
      data-renamed={isRenamed ? "" : undefined}
    >
      {/* wraps rather than truncates, as the form column can be narrow; the 11px radius
          is a full pill on one line and a soft box once the label wraps */}
      <span className="min-w-0 [overflow-wrap:anywhere]">{shownLabel}</span>
      <PencilIcon aria-hidden="true" className="size-3 shrink-0" />
    </button>
  );

  const fields = (
    <HeadingFields
      field={field}
      noun={noun}
      defaultLabel={defaultLabel}
      storesDefaultAsTyped={storesDefaultAsTyped}
      suggestions={suggestions}
      maxLength={maxLength}
      note={note}
      isDialog={isPhone}
      onDone={() => {
        setMenuOpen(false);
      }}
    />
  );

  if (isPhone) {
    return (
      <Dialog open={isOpen} onOpenChange={setMenuOpen}>
        <DialogTrigger asChild>{triggerButton}</DialogTrigger>

        <DialogContent
          // the footer stays put while the field and chips scroll, when the keyboard
          // leaves the dialog little room. Pinned near the top rather than centered: the
          // field takes focus as it opens, and a centered field can land where the
          // keyboard rises, so iOS scrolls the page under the dialog to reveal it and
          // leaves the form shifted once the dialog closes. The enter slide is cut to a
          // short drop, as the centered dialog's -48% would now travel half its height
          className="top-4 flex max-h-[calc(100dvh-2rem)] translate-y-0 flex-col gap-0 overflow-hidden p-0 data-[state=open]:![--tw-enter-translate-y:-0.5rem] data-[state=closed]:![--tw-exit-translate-y:-0.5rem] [&>button:last-child]:top-3.5"
          data-testid={`${testIdPrefix}PdfLabelMenu`}
        >
          {/* the title and hint can hold the tax label, up to 50 letters without a
              space, which would otherwise widen the dialog past the screen */}
          <DialogHeader className="shrink-0 border-b border-slate-200 px-5 py-4 text-left [overflow-wrap:anywhere]">
            <DialogTitle className="text-base">
              Rename the {lowerCaseWords(uiLabel)} {noun}
            </DialogTitle>
            <DialogDescription>{dialogDescription}</DialogDescription>
          </DialogHeader>

          {fields}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setMenuOpen}>
      {/* its own provider, for the delay: the app's opens tooltips at once */}
      <TooltipProvider delayDuration={500}>
        <Tooltip
          // never over the open menu
          open={isTooltipOpen && !isOpen}
          onOpenChange={(nextOpen) => {
            if (nextOpen && isTooltipSuppressedRef.current) return;

            setIsTooltipOpen(nextOpen);
          }}
        >
          <TooltipTrigger
            asChild
            onPointerLeave={() => {
              isTooltipSuppressedRef.current = false;
            }}
            onBlur={() => {
              isTooltipSuppressedRef.current = false;
            }}
          >
            <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            // above the seller dialog (z-[101]) when the chip sits in it
            className="z-[102] px-2 py-1 text-xs"
          >
            Rename in PDF
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <PopoverContent
        align="start"
        // the popover is a dialog; the phone one is named by its title, this one by its label
        aria-label={`Rename the ${lowerCaseWords(uiLabel)} ${noun}`}
        // above the seller dialog (z-[101]) when the chip sits in it; the popover's own
        // z-50 would put the menu behind it. Capped at the room Radix finds on its
        // side, so a menu made tall by long suggestions scrolls instead of running off
        // the screen with its Done button
        className="z-[102] flex max-h-[var(--radix-popover-content-available-height)] w-72 flex-col gap-3 overflow-y-auto p-3"
        data-testid={`${testIdPrefix}PdfLabelMenu`}
        onCloseAutoFocus={() => {
          isTooltipSuppressedRef.current = true;
        }}
      >
        {fields}
      </PopoverContent>
    </Popover>
  );
}

/** The heading field, the suggestions and the menu's footer. */
function HeadingFields({
  field,
  noun,
  defaultLabel,
  storesDefaultAsTyped,
  suggestions,
  maxLength,
  note,
  isDialog,
  onDone,
}: HeadingFieldsProps) {
  const inputId = useId();

  // the total and the due date have a label, a column or a party a heading
  const fieldName = noun === "label" ? "Label" : "Heading";
  const helpId = useId();

  const { value } = field;

  const hasTypedHeading = value.trim() !== "";

  const resetToDefault = () => {
    field.onChange("");

    // the button goes once the heading is empty, so focus moves
    // to the field rather than dropping out of the menu
    document.getElementById(inputId)?.focus();
  };

  const body = (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={inputId} className="text-[13px]">
          {fieldName} in the PDF
        </Label>
        <Input
          name={field.name}
          onBlur={field.onBlur}
          onChange={(event) => {
            field.onChange(event.target.value);
          }}
          value={value}
          id={inputId}
          placeholder={defaultLabel}
          maxLength={maxLength}
          aria-describedby={helpId}
          className="h-9 max-md:text-base"
          onKeyDown={(event) => {
            // Enter confirms, as the Done button does; an IME's Enter only picks a
            // candidate word, so it leaves the menu open
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

            event.preventDefault();
            onDone();
          }}
        />
        <p
          id={helpId}
          className="text-xs text-slate-500 [overflow-wrap:anywhere]"
        >
          Leave empty to use “{defaultLabel}” in the invoice&apos;s language.
          {note ? ` ${note}` : null}
        </p>
      </div>

      {suggestions.length > 0 ? (
        <div
          role="group"
          aria-label={`Suggested ${fieldName.toLowerCase()}s`}
          className="flex min-w-0 flex-wrap gap-1.5"
        >
          {suggestions.map((suggestion) => {
            // the default is stored as empty, so it stays translated
            const isDefault =
              !storesDefaultAsTyped && suggestion === defaultLabel;
            const isPressed = isDefault
              ? value.trim() === ""
              : value.trim() === suggestion;

            return (
              <button
                key={suggestion}
                type="button"
                aria-pressed={isPressed}
                onMouseDown={keepFieldFocused}
                onClick={() => {
                  field.onChange(isDefault ? "" : suggestion);
                }}
                className={cn(
                  // a minimum height rather than a fixed one, so a suggestion built from
                  // a long tax label wraps onto more lines instead of leaving the menu
                  "min-h-[26px] max-w-full rounded-[13px] px-2.5 py-1 text-left text-xs transition-[background-color,color,box-shadow,transform] duration-150 ease-out [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 active:scale-[0.97] max-md:min-h-9 max-md:rounded-[18px] max-md:text-sm",
                  isPressed
                    ? "bg-slate-900 text-white"
                    : "bg-slate-50 text-slate-800 shadow-[inset_0_0_0_1px_theme(colors.slate.200)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-slate-950 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[inset_0_0_0_1px_theme(colors.slate.300)]",
                )}
              >
                {suggestion}
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );

  if (isDialog) {
    return (
      <>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 py-4">
          {body}
        </div>

        {/* pinned under the scrolling body, side by side */}
        <DialogFooter className="shrink-0 flex-row gap-2 border-t border-slate-200 px-5 py-3">
          {hasTypedHeading ? (
            <Button
              variant="outline"
              size="lg"
              className="flex-1 px-4"
              onMouseDown={keepFieldFocused}
              onClick={resetToDefault}
            >
              Reset to default
            </Button>
          ) : null}
          <Button size="lg" className="flex-1" onClick={onDone}>
            Done
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      {body}

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5">
        {hasTypedHeading ? (
          <button
            type="button"
            onMouseDown={keepFieldFocused}
            onClick={resetToDefault}
            className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-950"
          >
            Reset to default
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onDone}
          className="h-8 rounded-lg bg-slate-900 px-3 text-[13px] font-medium text-white transition-transform hover:bg-slate-800 active:scale-[0.97]"
        >
          Done
        </button>
      </div>
    </>
  );
}

/**
 * Keeps focus in the heading field when a chip or the reset button is tapped. A tap that
 * moved focus to the button would close the phone's keyboard, and the dialog would jump
 * as the screen grew back, then jump again when the field took focus once more. The
 * button's click still fires; keyboard users never send a mousedown, so their focus
 * moves as usual.
 */
function keepFieldFocused(event: React.MouseEvent) {
  event.preventDefault();
}

/**
 * One-tap headings for an English invoice. The first is the column's default, which the
 * field stores as empty so it stays translated if the language changes.
 */
function getEnglishSuggestions({
  target,
  defaultLabel,
  taxLabelText,
}: GetEnglishSuggestionsArgs) {
  const taxLabel = taxLabelText || "VAT";

  const others = {
    name: ["Description", "Item", "Service"],
    quantity: ["Quantity", "Qty", "Hours"],
    unit: ["Unit", "UoM"],
    unitPrice: [`Price excl. ${taxLabel}`, "Unit price", "Rate"],
    net: [`Amount excl. ${taxLabel}`, "Subtotal", "Net"],
    vat: [taxLabel, "Tax amount", "Tax"],
    gross: [`Amount incl. ${taxLabel}`, "Total", "Line total"],
    stripeAmount: ["Amount", "Line total", "Subtotal"],
    seller: ["From", "Supplier", "Contractor", "Issued by"],
    buyer: ["Bill to", "Client", "Customer", "Billed to"],
    amountDue: ["Amount due", "Total due", "Balance due", "Total"],
    subtotal: ["Net", "Subtotal excl. tax"],
    totalExcludingTax: [`Total excl. ${taxLabel}`, "Net total"],
    total: [`Total incl. ${taxLabel}`, "Gross total"],
    paid: ["Amount paid", "Paid to date", "Deposit"],
    leftToPay: ["Balance due", "Amount due", "Remaining"],
    amountInWords: ["In words", "Total in words"],
    dueDate: ["Due date", "Payment due", "Pay by"],
    dateOfIssue: ["Invoice date", "Issue date", "Date"],
    invoiceNumber: ["Invoice no.", "Invoice #", "Number"],
    personAuthorizedToReceive: [
      "Received by",
      "Customer signature",
      "Accepted by",
    ],
    personAuthorizedToIssue: [
      "Issued by",
      "Authorized signature",
      "Seller signature",
    ],
    itemNumber: ["#", "Item", "Pos."],
    vatSummaryRate: ["Rate", "Tax rate"],
    vatSummaryTotal: ["Sum", "Totals"],
  } satisfies Record<PdfLabelTarget, string[]>;

  // a tax label of "Tax" would otherwise offer "Tax" twice, and the Stripe template's
  // "Amount Due" would sit beside "Amount due"
  return withoutCaseDuplicates([defaultLabel, ...others[target]]);
}

/**
 * The labels with any that differ from an earlier one only in letter case left out, so
 * the default, listed first, wins.
 */
function withoutCaseDuplicates(labels: readonly string[]) {
  const seen = new Set<string>();

  return labels.filter((label) => {
    const key = label.toLowerCase();

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  });
}

/**
 * The form's own name for a column or label, in the editor's language (English), shown
 * until the user types one.
 */
export function getPdfLabelUiName({
  target,
  taxLabelText,
}: GetPdfLabelUiNameArgs) {
  switch (target) {
    case "seller": {
      return "Seller";
    }
    case "buyer": {
      return "Buyer";
    }
    case "amountDue": {
      return "Total";
    }
    case "subtotal": {
      return "Subtotal";
    }
    case "totalExcludingTax": {
      return "Total excluding tax";
    }
    case "total": {
      return "Total";
    }
    case "paid": {
      return "Paid";
    }
    case "leftToPay": {
      return "Left to pay";
    }
    case "amountInWords": {
      return "Amount in words";
    }
    case "dueDate": {
      return "Payment due";
    }
    case "dateOfIssue": {
      return "Date of issue";
    }
    case "invoiceNumber": {
      return "Invoice number";
    }
    case "personAuthorizedToReceive": {
      return "Received by";
    }
    case "personAuthorizedToIssue": {
      return "Issued by";
    }
    case "itemNumber": {
      return "No";
    }
    case "vatSummaryRate": {
      return `${taxLabelText || "VAT"} rate`;
    }
    case "vatSummaryTotal": {
      return "Total";
    }
    case "name": {
      return "Name";
    }
    case "quantity": {
      return "Qty";
    }
    case "unit": {
      return "Unit";
    }
    case "unitPrice": {
      return "Unit price";
    }
    case "net": {
      return "Net amount";
    }
    case "vat": {
      return `${taxLabelText || "VAT"} amount`;
    }
    case "gross": {
      return "Gross amount";
    }
    case "stripeAmount": {
      return "Amount";
    }
  }
}

/** The phone dialog's line under its title: where the PDF prints what is renamed. */
function getDialogDescription(target: PdfLabelTarget) {
  switch (target) {
    case "seller": {
      return "The heading above the seller\u2019s details in the PDF.";
    }
    case "buyer": {
      return "The heading above the buyer\u2019s details in the PDF.";
    }
    case "amountDue": {
      return "Its label beside the amount to pay in the PDF.";
    }
    case "subtotal": {
      return "The first line of the PDF\u2019s totals, the sum of the items.";
    }
    case "totalExcludingTax": {
      return "Its label in the PDF\u2019s totals, the amount before tax.";
    }
    case "total": {
      return "Its label in the PDF\u2019s totals, the amount with tax.";
    }
    case "paid": {
      return "Its label on the line under the amount to pay in the PDF.";
    }
    case "leftToPay": {
      return "Its label on the line with what is left to pay in the PDF.";
    }
    case "amountInWords": {
      return "Its label before the amount written out in words in the PDF.";
    }
    case "dueDate": {
      return "Its label beside the due date in the PDF.";
    }
    case "dateOfIssue": {
      return "Its label beside the issue date in the PDF.";
    }
    case "invoiceNumber": {
      return "Its label beside the invoice number in the PDF.";
    }
    case "personAuthorizedToReceive": {
      return "The caption under the “received by” signature line in the PDF.";
    }
    case "personAuthorizedToIssue": {
      return "The caption under the “issued by” signature line in the PDF.";
    }
    case "itemNumber": {
      return "The heading over the item numbers in the PDF\u2019s items table.";
    }
    case "vatSummaryRate": {
      return "The heading over the rates in the PDF\u2019s summary table.";
    }
    case "vatSummaryTotal": {
      return "Its label on the last row of the PDF\u2019s summary table.";
    }
  }

  if (isPdfLabel(target)) {
    return "";
  }

  return isAmountColumn(target)
    ? "Its heading in the PDF\u2019s items table and VAT summary."
    : "Its heading in the PDF\u2019s items table.";
}

function isPdfLabel(target: PdfLabelTarget): target is PdfLabel {
  return target in PDF_LABEL_TEXT_FIELDS;
}

/** What the dialog and the button call the thing renamed. */
function getNoun(target: PdfLabelTarget) {
  if (target === "seller" || target === "buyer") {
    return "heading";
  }

  // headings over a column of the items table or the summary table
  if (target === "itemNumber" || target === "vatSummaryRate") {
    return "column";
  }

  return isPdfLabel(target) ? "label" : "column";
}

/**
 * The field a chip edits, with its value read as text: the invoice form's label fields
 * are strings, but a generic form's field value isn't typed as one.
 */
function toLabelField<T extends FieldValues>(
  field: ControllerRenderProps<T, Path<T>>,
): LabelField {
  return {
    name: field.name,
    onBlur: field.onBlur,
    onChange: (value: string) => {
      field.onChange(value);
    },
    value: typeof field.value === "string" ? field.value : "",
  };
}

/** Offered after the language's own tax label, on an English invoice. */
const TAX_LABEL_SUGGESTIONS = ["GST", "Sales tax", "Tax"] as const;

/** The seller's or buyer's details whose PDF label can be renamed. */
type ContactDetail = "email" | "accountNumber" | "swiftBic";

/** The form's own name for each detail, shown until the user types a label. */
const CONTACT_DETAIL_UI_NAMES = {
  email: "Email",
  accountNumber: "Account Number",
  swiftBic: "SWIFT/BIC",
} as const satisfies Record<ContactDetail, string>;

/** The detail as the phone dialog's description names it, after "the seller's". */
const CONTACT_DETAIL_DESCRIPTION_NOUNS = {
  email: "email",
  accountNumber: "account number",
  swiftBic: "SWIFT/BIC code",
} as const satisfies Record<ContactDetail, string>;

/** Offered after the PDF language's own label, on an English invoice. */
const CONTACT_DETAIL_SUGGESTIONS = {
  email: ["Email", "Contact", "Billing email"],
  accountNumber: ["IBAN", "Bank account"],
  swiftBic: ["BIC", "SWIFT code", "Sort code", "Routing number"],
} as const satisfies Record<ContactDetail, readonly string[]>;

/** The invoice field that holds each renamable label's typed text. */
const PDF_LABEL_FIELDS = {
  ...ITEM_COLUMN_LABEL_FIELDS,
  ...PDF_LABEL_TEXT_FIELDS,
} as const;

/** Something the PDF prints whose wording the user can change: a column or a label. */
export type PdfLabelTarget = ItemColumn | PdfLabel;

/**
 * "Gross amount" and "Account Number" read "gross amount" and "account number"
 * mid-sentence; an acronym like "VAT" or "SWIFT/BIC" keeps its case.
 */
function lowerCaseWords(label: string) {
  return label
    .split(" ")
    .map((word) => {
      return word === word.toUpperCase() ? word : word.toLowerCase();
    })
    .join(" ");
}

interface PdfLabelMenuProps {
  control: Control<InvoiceData>;
  /** Which column or label the menu renames. */
  target: PdfLabelTarget;
  /**
   * The invoice's tax label, for the default heading and the suggestions that name it.
   * Only the columns and the summary table's rate heading use it.
   */
  taxLabelText?: string;
  /**
   * The chip's name until a label is typed, where the form's usual one would mislead,
   * e.g. "Amount Due" for the Stripe template's amount due rather than "Total".
   */
  uiLabel?: string;
  /**
   * What an empty field prints, where the place the chip sits prints another default
   * than the column's own, e.g. the VAT summary's "Net" for the items' "Net amount".
   */
  defaultLabel?: string;
  /** Prefixes the chip's and menu's test ids; the target unless given. */
  testIdPrefix?: string;
  /** Added to the menu's help line, e.g. that the name is shared by every item. */
  note?: string;
  /** Restyles the label button, e.g. to match a form field's label. */
  className?: string;
}

interface TaxLabelMenuProps {
  control: Control<InvoiceData>;
  /** Follows the label on the chip where it heads a field, e.g. "rate" for "VAT rate". */
  chipSuffix?: string;
  /** Prefixes the chip's and menu's test ids, as two of these menus can show at once. */
  testIdPrefix?: string;
  /** Added to the menu's help line, e.g. that the name is shared by every item. */
  note?: string;
  /** Restyles the chip. */
  className?: string;
}

interface ContactDetailLabelMenuProps<T extends FieldValues> {
  /** The form that holds the seller or buyer: the invoice form or their dialog's. */
  control: Control<T>;
  /** The detail's label field in that form, e.g. `emailLabelText` or `seller.swiftBicLabelText`. */
  name: Path<T>;
  /** Whose detail it is. */
  party: "seller" | "buyer";
  /** Which detail the label sits before; only the seller has bank details. */
  detail: ContactDetail;
  /** The invoice's PDF language, for the default label and whether to suggest any. */
  language: InvoiceData["language"];
  /** Prefixes the chip's and menu's test ids. */
  testIdPrefix: string;
}

/** A text field the chip menu reads and writes. */
interface LabelField {
  name: string;
  onBlur: () => void;
  onChange: (value: string) => void;
  /** The typed label; empty prints the default. */
  value: string;
}

interface PdfLabelChipMenuProps {
  /** The label's field. */
  field: LabelField;
  /** The form's own name for what is renamed, shown on the chip until a label is typed. */
  uiLabel: string;
  /** The label an empty field prints, in the invoice's language. */
  defaultLabel: string;
  /**
   * Saves the default's chip as typed text instead of emptying the field, where the
   * field is shared with a table that prints another default for it.
   */
  storesDefaultAsTyped?: boolean;
  /** What the chip and dialog call the thing renamed. */
  noun: "heading" | "label" | "column";
  /** The phone dialog's line under its title. */
  dialogDescription: string;
  /** Labels offered as one-tap chips; empty when the invoice isn't in English. */
  suggestions: string[];
  /** Follows the label on the chip only, e.g. "rate" for "VAT rate". */
  chipSuffix?: string;
  /** Prefixes the chip's and menu's test ids. */
  testIdPrefix: string;
  /** Names the label in analytics events, e.g. `grossAmount` or `accountNumber`. */
  analyticsTarget: string;
  /** The invoice's PDF language, sent with the analytics events. */
  language: InvoiceData["language"];
  /** The longest label the field takes; the PDF labels' limit unless given. */
  maxLength?: number;
  /** Added to the menu's help line, e.g. that the name is shared by every item. */
  note?: string;
  /** Restyles the chip. */
  className?: string;
}

interface GetEnglishSuggestionsArgs {
  /** Which column or label the suggestions are for. */
  target: PdfLabelTarget;
  /** The heading an empty field prints, offered first. */
  defaultLabel: string;
  /** The invoice's tax label, for the suggestions that name it. */
  taxLabelText: string;
}

interface GetPdfLabelUiNameArgs {
  /** Which column or label to name. */
  target: PdfLabelTarget;
  /** The invoice's tax label, which names the tax amount. */
  taxLabelText: string;
}

interface HeadingFieldsProps {
  /** The label's field. */
  field: LabelField;
  /** A label gets a "Label" field, a column or party a "Heading" one. */
  noun: PdfLabelChipMenuProps["noun"];
  /** The heading an empty field prints, in the invoice's language. */
  defaultLabel: string;
  /** Saves the default's chip as typed text rather than emptying the field. */
  storesDefaultAsTyped: boolean;
  /** Headings offered as one-tap chips; empty when the invoice isn't in English. */
  suggestions: string[];
  /** The longest label the field takes. */
  maxLength: number;
  /** Added to the help line under the field. */
  note: string | undefined;
  /** In the phone's dialog: the body scrolls under a pinned footer of full-size buttons. */
  isDialog: boolean;
  /** Closes the menu, from the Done button or Enter in the field. */
  onDone: () => void;
}
