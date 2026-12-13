import { SlidersHorizontal } from "lucide-react";
import { Fragment, memo, useRef, useState } from "react";
import {
  type Control,
  Controller,
  type FieldErrors,
  type UseFormGetValues,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";

import {
  ErrorMessage,
  hiddenInPdfClassName,
} from "@/app/(main)/(app)/components/invoice-form/common";
import { AddPillButton } from "@/app/(main)/(app)/components/invoice-form/sections/components/add-pill-button";
import { InPdfSwitch } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-column-switch";
import {
  PdfLabelMenu,
  TaxLabelMenu,
} from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
import { SignaturePad } from "@/app/(main)/(app)/components/invoice-form/sections/components/signature-pad";
import {
  formatAmount,
  formatAmountInWordsWithCurrency,
} from "@/app/(main)/(app)/utils/format-amount";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import {
  getLeftToPay,
  readAmount,
} from "@/app/(main)/(app)/utils/get-left-to-pay";
import { getDefaultPdfLabel } from "@/app/(main)/(app)/utils/pdf-labels";
import {
  type InvoiceData,
  type SupportedCurrencies,
  type SupportedNumberFormatLocale,
} from "@/app/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsPhoneWidth } from "@/hooks/use-media-query";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";
import {
  getAmountInWords,
  getNumberFractionalPart,
} from "@/utils/invoice.utils";

/**
 * Everything under the items: the totals, the notes, and the optional parts of the PDF's
 * footer (payment method, QR code, signatures). An optional part waits behind a pill until
 * it's added, and the open ones are listed in the order the PDF prints them.
 */
export const InvoiceClosing = memo(function InvoiceClosing({
  control,
  errors,
  getValues,
  setValue,
  currency,
  template,
  numberFormatLocale,
  taxLabelText,
}: InvoiceClosingProps) {
  const isDefaultTemplate = template === "default";

  // A part starts open when the PDF already prints it, so a saved invoice looks the same
  // here as in its PDF: the payment method and signature lines print by default, a QR
  // code only once it has data. Those start in PDF order; a part added later goes after
  // the ones already open, so it appears below them, where the pill was.
  const [openOrder, setOpenOrder] = useState<ClosingPart[]>(() => {
    const data = getValues();
    const startsOpen: Record<ClosingPart, boolean> = {
      payment: data.paymentMethodFieldIsVisible || Boolean(data.paymentMethod),
      qr: Boolean(data.qrCodeData),
      signatures:
        data.personAuthorizedToReceiveFieldIsVisible ||
        data.personAuthorizedToIssueFieldIsVisible ||
        Boolean(data.personAuthorizedToReceiveName) ||
        Boolean(data.personAuthorizedToIssueName) ||
        Boolean(data.personAuthorizedToReceiveSignature) ||
        Boolean(data.personAuthorizedToIssueSignature),
    };

    return CLOSING_PARTS.map((part) => {
      return part.key;
    }).filter((part) => {
      return startsOpen[part];
    });
  });

  // the Stripe template prints no payment method and no signature lines
  const isAvailable = (part: ClosingPart) => {
    return isDefaultTemplate || part === "qr";
  };

  const closedParts = CLOSING_PARTS.filter((part) => {
    return isAvailable(part.key) && !openOrder.includes(part.key);
  });

  const openPart = (part: ClosingPart) => {
    setOpenOrder((current) => {
      return current.includes(part) ? current : [...current, part];
    });

    PART_ON_ADD[part](setValue);

    trackEvent({ event: PART_EVENTS[part].add });

    // the card mounts in this click's render, so focus its first field on the next frame.
    // By id: the card's switch renders a hidden checkbox that a generic query would find.
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`#${FIRST_FIELD_ID[part]}`)?.focus();
    });
  };

  const removePart = (part: ClosingPart) => {
    setOpenOrder((current) => {
      return current.filter((openPart) => {
        return openPart !== part;
      });
    });

    PART_ON_REMOVE[part](setValue);

    trackEvent({ event: PART_EVENTS[part].remove });

    // the card unmounts with the focused Remove button in it, so hand focus to its pill
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(`[data-testid="addClosingPart-${part}"]`)
        ?.focus();
    });
  };

  // each part's card, keyed so the open ones can render in the order they were added
  const partCards: Record<ClosingPart, () => React.ReactNode> = {
    payment: () => {
      return (
        <PartCard
          part="payment"
          title="Payment method"
          headerSwitch={
            <InPdfSwitch
              control={control}
              name="paymentMethodFieldIsVisible"
              ariaLabel="Show Payment Method in PDF"
              tooltip="Show the payment method in the PDF"
              testId="paymentMethodFieldIsVisible"
            />
          }
          visibilityField="paymentMethodFieldIsVisible"
          control={control}
          onRemove={() => {
            removePart("payment");
          }}
        >
          <Controller
            name="paymentMethod"
            control={control}
            render={({ field }) => {
              return (
                <Input
                  {...field}
                  id="paymentMethod"
                  aria-label="Payment Method"
                  type="text"
                  placeholder="e.g. Bank transfer, Card, PayPal"
                  className="h-9 max-md:text-base"
                />
              );
            }}
          />
          {errors.paymentMethod ? (
            <ErrorMessage>{errors.paymentMethod.message}</ErrorMessage>
          ) : null}
        </PartCard>
      );
    },
    qr: () => {
      return (
        <PartCard
          part="qr"
          title="QR code"
          headerSwitch={
            <InPdfSwitch
              control={control}
              name="qrCodeIsVisible"
              ariaLabel="Show QR Code in PDF"
              tooltip="Show the QR code in the PDF"
            />
          }
          visibilityField="qrCodeIsVisible"
          control={control}
          onRemove={() => {
            removePart("qr");
          }}
        >
          <Controller
            name="qrCodeData"
            control={control}
            render={({ field }) => {
              return (
                <Input
                  {...field}
                  onChange={(event) => {
                    const wasEmpty = !field.value;

                    field.onChange(event);

                    // once per QR code, when it first gets data, not on every keystroke
                    if (wasEmpty && event.target.value) {
                      trackEvent({
                        event: "qr_code_data_added",
                        data: { invoice_template: template },
                      });
                    }
                  }}
                  id="qrCodeData"
                  aria-label="QR code link or text"
                  type="text"
                  placeholder="Link or text to encode"
                  className="h-9 max-md:text-base"
                  data-testid="qrCodeData"
                />
              );
            }}
          />
          {errors.qrCodeData ? (
            <ErrorMessage>{errors.qrCodeData.message}</ErrorMessage>
          ) : null}
          <Controller
            name="qrCodeDescription"
            control={control}
            render={({ field }) => {
              return (
                <Input
                  {...field}
                  id="qrCodeDescription"
                  aria-label="QR code caption"
                  type="text"
                  placeholder="Caption (optional), e.g. Scan to pay"
                  className="h-9 max-md:text-base"
                  data-testid="qrCodeDescription"
                />
              );
            }}
          />
          {errors.qrCodeDescription ? (
            <ErrorMessage>{errors.qrCodeDescription.message}</ErrorMessage>
          ) : null}
          <p className="text-xs text-slate-500">
            Printed at the bottom of the PDF.
          </p>
        </PartCard>
      );
    },
    signatures: () => {
      return (
        <PartCard
          part="signatures"
          title="Signatures"
          control={control}
          onRemove={() => {
            removePart("signatures");
          }}
        >
          <div className="flex flex-col gap-4">
            {SIGNERS.map((signer) => {
              return (
                <SignerField
                  key={signer.nameField}
                  control={control}
                  signer={signer}
                  error={errors[signer.nameField]?.message}
                />
              );
            })}
          </div>
          <p className="text-xs text-slate-500">
            Draw with a mouse, trackpad or finger. The name and signature print
            above the signature line at the bottom of the PDF; leave both empty
            for a blank line to sign on paper.
          </p>
        </PartCard>
      );
    },
  };

  return (
    <div className="flex flex-col gap-5" data-testid="final-section">
      <TotalsCard
        control={control}
        currency={currency}
        template={template}
        numberFormatLocale={numberFormatLocale}
        taxLabelText={taxLabelText}
        totalError={errors.total?.message}
      />

      <NotesField control={control} error={errors.notes?.message} />

      {openOrder
        .filter((part) => {
          return isAvailable(part);
        })
        .map((part) => {
          return <Fragment key={part}>{partCards[part]()}</Fragment>;
        })}

      {closedParts.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {closedParts.map((part) => {
            return (
              <AddPillButton
                key={part.key}
                testId={`addClosingPart-${part.key}`}
                onClick={() => {
                  openPart(part.key);
                }}
              >
                {part.label}
              </AddPillButton>
            );
          })}
        </div>
      ) : null}
    </div>
  );
});

/**
 * Subtotal, tax and the invoice total, the total large since it's the number that's paid.
 * Both templates show the same card with the same fixed names; only its header differs,
 * whose "Edit rows" renames and hides the rows each template's PDF prints.
 */
function TotalsCard({
  control,
  currency,
  template,
  numberFormatLocale,
  taxLabelText,
  totalError,
}: TotalsCardProps) {
  const [items, total] = useWatch({ control, name: ["items", "total"] });

  const formatMoney = (amount: number) => {
    return formatMoneyForTemplate({
      amount,
      currency,
      numberFormatLocale,
      template,
    });
  };

  const sumOf = (key: "netAmount" | "vatAmount") => {
    return items.reduce((sum, item) => {
      // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- the calculated amounts can arrive as strings from a restored invoice
      return sum + (Number(item[key]) || 0);
    }, 0);
  };

  return (
    <div>
      <dl className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 pb-1 text-sm tabular-nums">
        {template === "stripe" ? (
          <StripeTotalsHeader
            control={control}
            // the PDF prints "Total excluding tax" and the tax rows only for a numeric rate
            hasTaxRate={items.some((item) => {
              return isNumericTaxRate(item.vat);
            })}
          />
        ) : (
          <PaymentRowsHeader
            control={control}
            currency={currency}
            numberFormatLocale={numberFormatLocale}
          />
        )}
        {/* fixed names, the same in every language and after any rename: the PDF's own
            names live in Edit rows */}
        <TotalsRow
          name="Subtotal"
          amount={formatMoney(sumOf("netAmount"))}
          amountTestId="totalNetAmount"
        />
        {/* shown even when no item has a tax rate, as in the default template */}
        <TotalsRow
          name={taxLabelText}
          amount={formatMoney(sumOf("vatAmount"))}
          amountTestId="totalVatAmount"
        />
        <div className="flex min-h-12 items-center justify-between gap-3 border-t border-slate-200">
          <dt className="min-w-0 font-medium">Total</dt>
          <dd className="shrink-0 text-lg font-bold" data-testid="total">
            {formatMoney(total)}
          </dd>
        </div>
      </dl>
      {totalError ? <ErrorMessage>{totalError}</ErrorMessage> : null}
    </div>
  );
}

/**
 * The default totals card's header: how many of the lines under the amount to pay are left
 * out of the PDF, only while any is, and "Edit rows", which opens their settings.
 */
function PaymentRowsHeader({
  control,
  currency,
  numberFormatLocale,
}: PaymentRowsProps) {
  const visibility = useWatch({
    control,
    name: PAYMENT_ROWS.map((row) => {
      return row.visibilityField;
    }),
  });
  const hiddenRowCount = visibility.filter((isVisible) => {
    return !isVisible;
  }).length;

  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-200">
      <p
        className="text-xs text-slate-500"
        data-testid="paymentRowsHiddenCount"
      >
        {hiddenRowCount > 0
          ? `${hiddenRowCount} ${hiddenRowCount === 1 ? "row" : "rows"} left out of the PDF`
          : null}
      </p>
      <PaymentRowsDialog
        control={control}
        currency={currency}
        numberFormatLocale={numberFormatLocale}
      />
    </div>
  );
}

/**
 * The default template's "Edit rows": the amount to pay and the lines the PDF prints under
 * it ("Paid", "Left to pay", "Amount in words"), each with its rename chip and, but for the
 * amount to pay, an "In PDF" switch. Paid takes the amount already paid, Left to pay shows
 * the total minus it, and Amount in words picks which of the two it spells out.
 */
function PaymentRowsDialog({
  control,
  currency,
  numberFormatLocale,
}: PaymentRowsProps) {
  const labels = useTotalsLabels(control);
  const [total, paidAmount, isPaidVisible = true] = useWatch({
    control,
    name: ["total", "paidAmount", "paidRowIsVisible"],
  });
  const leftToPay = getLeftToPay({ total, paidAmount });
  const hasPaidAmount = readAmount(paidAmount) > 0;

  // written as the PDF writes it: "10 329,80 EUR" on a German invoice
  const formatPdfMoney = (amount: number) => {
    return `${formatAmount({ amount, numberFormatLocale })} ${currency}`;
  };

  return (
    <EditRowsDialog description="Left to pay is the total minus what’s been paid.">
      <TotalsRowField
        name={
          <PdfLabelMenu
            control={control}
            target="amountDue"
            // the PDF's own name for it ("To pay"), which the card calls "Total"
            uiLabel={labels.amountDueUiName}
          />
        }
        control={control}
      />
      <TotalsRowField
        name={<PdfLabelMenu control={control} target="paid" />}
        control={control}
        visibilityField="paidRowIsVisible"
        switchName="Paid"
      >
        <PaidAmountField control={control} currency={currency} />
        {/* a hidden Paid line still comes off the total, or the PDF's sums wouldn't add up */}
        {!isPaidVisible && hasPaidAmount ? (
          <p className="text-xs text-slate-500">
            Left to pay still takes it off the total.
          </p>
        ) : null}
      </TotalsRowField>
      <TotalsRowField
        name={<PdfLabelMenu control={control} target="leftToPay" />}
        control={control}
        visibilityField="leftToPayRowIsVisible"
        switchName="Left to pay"
      >
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 text-[13px]">
          <span className="text-slate-500">Total minus paid</span>
          <span
            className="font-semibold tabular-nums"
            data-testid="leftToPayAmount"
          >
            {formatPdfMoney(leftToPay)}
          </span>
        </div>
      </TotalsRowField>
      <TotalsRowField
        name={<PdfLabelMenu control={control} target="amountInWords" />}
        control={control}
        visibilityField="amountInWordsRowIsVisible"
        switchName="Amount in words"
      >
        <AmountInWordsSourceField
          control={control}
          currency={currency}
          leftToPay={leftToPay}
        />
      </TotalsRowField>
    </EditRowsDialog>
  );
}

/** The Paid row's amount: what's already been paid of the total, in the invoice currency. */
function PaidAmountField({ control, currency }: PaidAmountFieldProps) {
  return (
    <Controller
      name="paidAmount"
      control={control}
      render={({ field, fieldState }) => {
        return (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <Label
                htmlFor="paidAmount"
                className="text-[13px] font-normal text-slate-500"
              >
                Amount paid
              </Label>
              <div className="w-52 max-w-full">
                <MoneyInput
                  {...field}
                  // a saved invoice from before the field has none, which reads as nothing paid
                  value={field.value ?? ""}
                  id="paidAmount"
                  currency={currency}
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  className={cn(
                    "h-9 w-full text-right tabular-nums max-md:text-base",
                    fieldState.error ? "border-red-500" : null,
                  )}
                  dataTestId="paidAmount"
                />
              </div>
            </div>
            {fieldState.error?.message ? (
              <ErrorMessage>{fieldState.error.message}</ErrorMessage>
            ) : null}
          </div>
        );
      }}
    />
  );
}

/**
 * Which amount the "Amount in words" line spells out, the total to pay or what's left to
 * pay, with the words as the PDF prints them underneath.
 */
function AmountInWordsSourceField({
  control,
  currency,
  leftToPay,
}: AmountInWordsSourceFieldProps) {
  const [total, language, source = "total"] = useWatch({
    control,
    name: ["total", "language", "amountInWordsSource"],
  });

  const amount = source === "leftToPay" ? leftToPay : readAmount(total);
  const words = formatAmountInWordsWithCurrency({
    amountInWords: getAmountInWords({ amount, language }),
    currency,
    fractionalPart: getNumberFractionalPart(amount),
  });

  return (
    <div className="flex flex-col gap-2">
      <Controller
        name="amountInWordsSource"
        control={control}
        render={({ field }) => {
          const checked = field.value ?? "total";

          return (
            <fieldset className="flex flex-wrap items-center gap-2">
              <legend className="float-left me-1 text-[13px] text-slate-500">
                Spells out
              </legend>
              {AMOUNT_IN_WORDS_SOURCES.map((option) => {
                return (
                  <label key={option.value} className="relative">
                    <input
                      type="radio"
                      name={field.name}
                      value={option.value}
                      checked={checked === option.value}
                      onChange={() => {
                        field.onChange(option.value);
                      }}
                      onBlur={field.onBlur}
                      className="peer sr-only"
                      data-testid={`amountInWordsSource-${option.value}`}
                    />
                    <span className="inline-flex h-7 cursor-pointer items-center rounded-full border border-slate-200 bg-white px-3 text-[13px] text-slate-700 transition-colors hover:bg-slate-50 peer-checked:border-slate-900 peer-checked:bg-slate-900 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-slate-400 peer-focus-visible:ring-offset-1 max-md:h-9">
                      {option.label}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          );
        }}
      />
      <p
        className="rounded-md bg-slate-50 px-2.5 py-2 text-[13px] leading-[18px] text-slate-700 [overflow-wrap:anywhere]"
        data-testid="amountInWordsPreview"
      >
        {words}
      </p>
    </div>
  );
}

/**
 * The Stripe totals card's header: how many of its PDF's totals rows are left out, only
 * while any is, and "Edit rows", the one place for every totals row the PDF prints: each
 * one's name, and a switch that leaves it out ("Total excluding tax" and "Total" always
 * repeat another amount, and the subtotal and tax rows aren't needed on every invoice).
 */
function StripeTotalsHeader({ control, hasTaxRate }: StripeTotalsHeaderProps) {
  const [
    isSubtotalVisible = true,
    isTotalExcludingTaxVisible = true,
    areVatRowsVisible = true,
    isTotalVisible = true,
  ] = useWatch({
    control,
    name: [
      "stripeSubtotalRowIsVisible",
      "stripeTotalExcludingTaxRowIsVisible",
      "stripeVatRowsAreVisible",
      "stripeTotalRowIsVisible",
    ],
  });

  // the rows the PDF can print here; Amount Due always prints
  const rowVisibility = hasTaxRate
    ? [isSubtotalVisible, isTotalExcludingTaxVisible, areVatRowsVisible]
    : [isSubtotalVisible];
  const hiddenRowCount = [...rowVisibility, isTotalVisible].filter(
    (isVisible) => {
      return !isVisible;
    },
  ).length;

  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-200">
      {/* only worth saying while rows are off */}
      <p className="text-xs text-slate-500">
        {hiddenRowCount > 0
          ? `${hiddenRowCount} ${hiddenRowCount === 1 ? "row" : "rows"} left out of the PDF`
          : null}
      </p>
      <StripeTotalsRowsDialog control={control} hasTaxRate={hasTaxRate} />
    </div>
  );
}

/**
 * "Edit rows": a dialog with every totals row the Stripe PDF prints, each with a field
 * that renames it and, but for the amount due, an "In PDF" switch. The tax row's name is
 * the invoice's tax label, so renaming it here renames the tax everywhere.
 */
function StripeTotalsRowsDialog({
  control,
  hasTaxRate,
}: StripeTotalsRowsDialogProps) {
  const labels = useTotalsLabels(control);
  // the tax switch and the totals' suggestions ("Total excl. GST") follow the tax's name,
  // trimmed since the items' tax field holds it as typed
  const taxLabelText =
    useWatch({ control, name: "taxLabelText" })?.trim() || "VAT";

  return (
    <EditRowsDialog
      description={
        hasTaxRate
          ? `${labels.totalExcludingTax} repeats ${labels.subtotal}, and ${labels.total} repeats ${labels.amountDue}.`
          : `${labels.total} repeats ${labels.amountDue}.`
      }
    >
      <TotalsRowField
        name={<PdfLabelMenu control={control} target="subtotal" />}
        control={control}
        visibilityField="stripeSubtotalRowIsVisible"
        switchName="Subtotal"
        tooltip="The items added up before tax."
      />
      {hasTaxRate ? (
        <>
          <TotalsRowField
            name={
              <PdfLabelMenu
                control={control}
                target="totalExcludingTax"
                taxLabelText={taxLabelText}
              />
            }
            control={control}
            visibilityField="stripeTotalExcludingTaxRowIsVisible"
            switchName="Total excluding tax"
          />
          <TotalsRowField
            name={<TaxLabelMenu control={control} />}
            control={control}
            visibilityField="stripeVatRowsAreVisible"
            switchName={taxLabelText}
            tooltip="One row for each taxed item."
          />
        </>
      ) : null}
      <TotalsRowField
        name={
          <PdfLabelMenu
            control={control}
            target="total"
            taxLabelText={taxLabelText}
          />
        }
        control={control}
        visibilityField="stripeTotalRowIsVisible"
        switchName="Total"
      />
      <TotalsRowField
        name={
          <PdfLabelMenu
            control={control}
            target="amountDue"
            // the PDF's own name for it ("Amount Due"), which the card calls "Total"
            uiLabel={labels.amountDueUiName}
          />
        }
        control={control}
      />
    </EditRowsDialog>
  );
}

/**
 * Either template's "Edit rows": an outlined button on the totals card, with a tooltip
 * saying what it's for, opening the "Totals rows" dialog of rename chips and "In PDF"
 * switches.
 */
function EditRowsDialog({ description, children }: EditRowsDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  // closing the dialog hands focus back to the button, which would pop the tooltip up
  // again; it waits until the pointer or focus leaves
  const isTooltipSuppressedRef = useRef(false);

  // the button names the dialog; the tooltip says what it's for. Phones get none, as
  // there is no hover and the dialog's description says it
  const isPhone = useIsPhoneWidth() ?? false;

  // outlined, so it reads as a button on the grey card rather than a label
  const triggerButton = (
    <DialogTrigger asChild>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5 px-2.5 text-[13px] font-normal text-slate-700"
      >
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        Edit rows
      </Button>
    </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {isPhone ? (
        triggerButton
      ) : (
        // its own provider, for the delay: the app's opens tooltips at once, which
        // would flash as the pointer crosses the card
        <TooltipProvider delayDuration={500}>
          <Tooltip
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
              {triggerButton}
            </TooltipTrigger>
            <TooltipContent side="top" className="px-2 py-1 text-xs">
              Rename or hide totals rows
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      <DialogContent
        // the panel only holds focus until Tab reaches a row, so it draws no outline
        // of its own around the whole dialog
        className="max-w-md outline-none sm:max-w-md"
        onCloseAutoFocus={() => {
          isTooltipSuppressedRef.current = true;
        }}
        // focus the dialog, not its first chip, whose tooltip would pop up over the
        // rows before anything is picked
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus();
          }
        }}
      >
        <DialogHeader className="text-left">
          <DialogTitle>Totals rows</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-1.5 text-sm">{children}</ul>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * One row of either template's "Edit rows" dialog: its name as a rename chip, like the
 * form's other PDF labels, and its "In PDF" switch. A row without a switch always prints.
 */
function TotalsRowField({
  name,
  control,
  visibilityField,
  switchName,
  tooltip,
  children,
}: TotalsRowFieldProps) {
  const row = (
    <>
      <span className="min-w-0">{name}</span>
      {visibilityField ? (
        <InPdfSwitch
          control={control}
          name={visibilityField}
          ariaLabel={`Show ${switchName} in PDF`}
          tooltip={tooltip}
          testId={visibilityField}
        />
      ) : (
        <span className="whitespace-nowrap text-xs text-slate-500">
          Always in PDF
        </span>
      )}
    </>
  );

  return children ? (
    <li className="flex flex-col gap-1.5 border-t border-slate-100 pb-1.5 pt-1.5">
      <div className="flex min-h-9 items-center justify-between gap-3">
        {row}
      </div>
      <div className="flex flex-col gap-1.5 ps-3">{children}</div>
    </li>
  ) : (
    <li className="flex min-h-9 items-center justify-between gap-3">{row}</li>
  );
}

/** One row of the totals card: its name and its amount. */
function TotalsRow({ name, amount, amountTestId }: TotalsRowProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      {/* wraps, so a long unbroken name can't push its amount out */}
      <dt className="min-w-0 text-slate-500 [overflow-wrap:anywhere]">
        {name}
      </dt>
      <dd className="shrink-0" data-testid={amountTestId}>
        {amount}
      </dd>
    </div>
  );
}

/**
 * The totals rows' names as the PDF prints them: the typed one, or the PDF
 * language's default, which `defaults` also gives for the fields' placeholders.
 */
function useTotalsLabels(control: Control<InvoiceData>) {
  const [
    language,
    template,
    subtotalLabel,
    totalExcludingTaxLabel,
    totalLabel,
    amountDueLabel,
  ] = useWatch({
    control,
    name: [
      "language",
      "template",
      "subtotalLabel",
      "totalExcludingTaxLabel",
      "totalLabel",
      "amountDueLabel",
    ],
  });

  const getDefault = (label: StripeTotalsLabelName) => {
    return getDefaultPdfLabel({ invoiceData: { language, template }, label });
  };
  const defaults = {
    subtotal: getDefault("subtotal"),
    totalExcludingTax: getDefault("totalExcludingTax"),
    total: getDefault("total"),
    amountDue: getDefault("amountDue"),
  };
  // the amount to pay's pill in Edit rows: the template's English PDF name ("To pay",
  // "Amount Due"), in English like the dialog's other pills whatever the invoice language
  const amountDueUiName = getDefaultPdfLabel({
    invoiceData: { language: "en", template },
    label: "amountDue",
  });

  return {
    defaults,
    subtotal: subtotalLabel?.trim() || defaults.subtotal,
    totalExcludingTax:
      totalExcludingTaxLabel?.trim() || defaults.totalExcludingTax,
    total: totalLabel?.trim() || defaults.total,
    amountDue: amountDueLabel?.trim() || defaults.amountDue,
    amountDueUiName,
  };
}

/**
 * Whether an item's tax rate is a number, as the schema reads it. The form holds what was
 * typed, so "8" is still text here until the invoice is parsed.
 */
function isNumericTaxRate(vat: unknown) {
  if (typeof vat === "number") return true;
  if (typeof vat !== "string" || vat.trim() === "") return false;

  return !Number.isNaN(Number(vat.trim()));
}

/** The invoice's notes, always shown, with their own "In PDF" switch. */
function NotesField({ control, error }: NotesFieldProps) {
  const isVisible = useWatch({ control, name: "notesFieldIsVisible" });

  return (
    <div className={hiddenInPdfClassName(!isVisible)}>
      <div className="mb-2.5 flex min-h-5 items-center justify-between gap-2">
        <Label htmlFor="notes">Notes</Label>
        <InPdfSwitch
          control={control}
          name="notesFieldIsVisible"
          ariaLabel="Show Notes in PDF"
          tooltip="Show the notes in the PDF"
        />
      </div>
      <Controller
        name="notes"
        control={control}
        render={({ field }) => {
          return (
            <Textarea {...field} id="notes" rows={2} data-testid="notes" />
          );
        }}
      />
      {error ? <ErrorMessage>{error}</ErrorMessage> : null}
    </div>
  );
}

/** A white card for one optional part of the PDF footer: its title, switch and Remove. */
function PartCard({
  part,
  title,
  headerSwitch,
  visibilityField,
  control,
  onRemove,
  children,
}: PartCardProps) {
  return (
    <section
      aria-label={title}
      data-closing-part={part}
      className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-3"
    >
      <div className="-my-1 -me-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="whitespace-nowrap text-sm font-semibold">{title}</span>
        <div className="ms-auto flex items-center gap-2">
          {headerSwitch}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[13px] font-normal text-slate-500 max-md:h-11"
            aria-label={`Remove ${title.toLowerCase()}`}
            onClick={onRemove}
          >
            Remove
          </Button>
        </div>
      </div>
      {visibilityField ? (
        <HiddenInPdfFade control={control} field={visibilityField}>
          {children}
        </HiddenInPdfFade>
      ) : (
        children
      )}
    </section>
  );
}

/** Fades a card's fields while its switch leaves it out of the PDF. */
function HiddenInPdfFade({ control, field, children }: HiddenInPdfFadeProps) {
  const isVisible = useWatch({ control, name: field });

  return (
    <div
      className={cn("flex flex-col gap-3", hiddenInPdfClassName(!isVisible))}
    >
      {children}
    </div>
  );
}

/** One signature line: who signs, their drawn signature, and whether the line prints. */
function SignerField({ control, signer, error }: SignerFieldProps) {
  const isVisible = useWatch({ control, name: signer.visibilityField });

  return (
    <div
      role="group"
      aria-label={signer.label}
      className={cn("min-w-0", hiddenInPdfClassName(!isVisible))}
    >
      <div className="mb-2.5 flex min-h-5 items-center justify-between gap-2">
        {/* the button names the line and renames the caption the PDF prints under
            it; the label stays for screen readers */}
        <Label htmlFor={signer.nameField} className="sr-only">
          {signer.label}
        </Label>
        <PdfLabelMenu control={control} target={signer.pdfLabel} />
        <InPdfSwitch
          control={control}
          name={signer.visibilityField}
          ariaLabel={signer.switchLabel}
          tooltip={`Show the "${signer.label}" signature line in the PDF`}
        />
      </div>
      <Controller
        name={signer.nameField}
        control={control}
        render={({ field }) => {
          return (
            <Input
              {...field}
              id={signer.nameField}
              type="text"
              placeholder="Name"
              className="h-9 max-md:text-base"
              data-testid={signer.nameField}
            />
          );
        }}
      />
      {error ? <ErrorMessage>{error}</ErrorMessage> : null}
      <div className="mt-2">
        <Controller
          name={signer.signatureField}
          control={control}
          render={({ field }) => {
            return (
              <SignaturePad
                value={field.value ?? ""}
                onChange={(signature) => {
                  const hadSignature = Boolean(field.value);

                  field.onChange(signature);

                  // the pad saves after every pause in drawing, so only the first save of
                  // a signature and the Clear that empties it count
                  if (!hadSignature && signature) {
                    trackEvent({
                      event: "signature_drawn",
                      data: { signer: signer.analyticsKey },
                    });
                  } else if (hadSignature && !signature) {
                    trackEvent({
                      event: "signature_cleared",
                      data: { signer: signer.analyticsKey },
                    });
                  }
                }}
                label={signer.label}
                testId={signer.signatureField}
              />
            );
          }}
        />
      </div>
    </div>
  );
}

type ClosingPart = "payment" | "qr" | "signatures";

/** The optional parts, in the order the PDF prints them, which is also the pill order. */
const CLOSING_PARTS = [
  { key: "payment", label: "Payment method" },
  { key: "qr", label: "QR code" },
  { key: "signatures", label: "Signatures" },
] as const satisfies ReadonlyArray<{ key: ClosingPart; label: string }>;

/** The field a part's card opens on. */
const FIRST_FIELD_ID = {
  payment: "paymentMethod",
  qr: "qrCodeData",
  signatures: "personAuthorizedToReceiveName",
} as const satisfies Record<ClosingPart, string>;

/**
 * One analytics event per part and action, so each shows up on its own in Umami and
 * PostHog rather than behind a `part` property.
 */
const PART_EVENTS = {
  payment: { add: "add_payment_method", remove: "remove_payment_method" },
  qr: { add: "add_qr_code", remove: "remove_qr_code" },
  signatures: { add: "add_signatures", remove: "remove_signatures" },
} as const satisfies Record<ClosingPart, { add: string; remove: string }>;

const DIRTY = { shouldDirty: true } as const;

/** Adding a part turns it on in the PDF, since that's why it was added. */
const PART_ON_ADD: Record<ClosingPart, PartUpdate> = {
  payment: (setValue) => {
    setValue("paymentMethodFieldIsVisible", true, DIRTY);
  },
  qr: (setValue) => {
    setValue("qrCodeIsVisible", true, DIRTY);
  },
  signatures: (setValue) => {
    setValue("personAuthorizedToReceiveFieldIsVisible", true, DIRTY);
    setValue("personAuthorizedToIssueFieldIsVisible", true, DIRTY);
  },
};

/** Removing a part takes it out of the PDF and clears it, so nothing stays behind. */
const PART_ON_REMOVE: Record<ClosingPart, PartUpdate> = {
  payment: (setValue) => {
    setValue("paymentMethod", "", DIRTY);
    setValue("paymentMethodFieldIsVisible", false, DIRTY);
  },
  qr: (setValue) => {
    setValue("qrCodeData", "", DIRTY);
    setValue("qrCodeDescription", "", DIRTY);
  },
  signatures: (setValue) => {
    setValue("personAuthorizedToReceiveName", "", DIRTY);
    setValue("personAuthorizedToReceiveSignature", "", DIRTY);
    setValue("personAuthorizedToReceiveFieldIsVisible", false, DIRTY);
    setValue("personAuthorizedToIssueName", "", DIRTY);
    setValue("personAuthorizedToIssueSignature", "", DIRTY);
    setValue("personAuthorizedToIssueFieldIsVisible", false, DIRTY);
  },
};

/** The default template's lines under the amount to pay, in the PDF's order. */
const PAYMENT_ROWS = [
  { target: "paid", uiName: "Paid", visibilityField: "paidRowIsVisible" },
  {
    target: "leftToPay",
    uiName: "Left to pay",
    visibilityField: "leftToPayRowIsVisible",
  },
  {
    target: "amountInWords",
    uiName: "Amount in words",
    visibilityField: "amountInWordsRowIsVisible",
  },
] as const;

/** The amounts the "Amount in words" line can spell out, in the form's words. */
const AMOUNT_IN_WORDS_SOURCES = [
  { value: "total", label: "To pay" },
  { value: "leftToPay", label: "Left to pay" },
] as const;

/** The signature lines, in the PDF's order: received by on the left, issued by on the right. */
const SIGNERS = [
  {
    label: "Received by",
    pdfLabel: "personAuthorizedToReceive",
    nameField: "personAuthorizedToReceiveName",
    signatureField: "personAuthorizedToReceiveSignature",
    visibilityField: "personAuthorizedToReceiveFieldIsVisible",
    switchLabel: "Show Person Authorized to Receive in PDF",
    analyticsKey: "received_by",
  },
  {
    label: "Issued by",
    pdfLabel: "personAuthorizedToIssue",
    nameField: "personAuthorizedToIssueName",
    signatureField: "personAuthorizedToIssueSignature",
    visibilityField: "personAuthorizedToIssueFieldIsVisible",
    switchLabel: "Show Person Authorized to Issue in PDF",
    analyticsKey: "issued_by",
  },
] as const;

/** Sets the form fields that adding or removing one part changes. */
type PartUpdate = (setValue: UseFormSetValue<InvoiceData>) => void;

interface InvoiceClosingProps {
  control: Control<InvoiceData>;
  errors: FieldErrors<InvoiceData>;
  getValues: UseFormGetValues<InvoiceData>;
  setValue: UseFormSetValue<InvoiceData>;
  currency: SupportedCurrencies;
  template: InvoiceData["template"];
  /** The invoice's number format, already resolved against its language. */
  numberFormatLocale: SupportedNumberFormatLocale;
  taxLabelText: string;
}

interface TotalsCardProps {
  control: Control<InvoiceData>;
  currency: SupportedCurrencies;
  template: InvoiceData["template"];
  numberFormatLocale: SupportedNumberFormatLocale;
  taxLabelText: string;
  totalError: string | undefined;
}

interface StripeTotalsHeaderProps {
  control: Control<InvoiceData>;
  /** Whether any item has a numeric tax rate, without which the PDF prints no tax rows. */
  hasTaxRate: boolean;
}

interface StripeTotalsRowsDialogProps {
  control: Control<InvoiceData>;
  /** Whether any item has a numeric tax rate, without which the PDF prints no tax rows. */
  hasTaxRate: boolean;
}

interface TotalsRowFieldProps {
  /** The row's rename chip. */
  name: React.ReactNode;
  control: Control<InvoiceData>;
  /** The setting that shows or hides the row; none for a row that always prints. */
  visibilityField?:
    | "stripeSubtotalRowIsVisible"
    | "stripeTotalExcludingTaxRowIsVisible"
    | "stripeVatRowsAreVisible"
    | "stripeTotalRowIsVisible"
    | (typeof PAYMENT_ROWS)[number]["visibilityField"];
  /** What the switch shows or hides, in the form's words. */
  switchName?: string;
  /** Adds what the row's name doesn't say; the dialog's description covers the repeats. */
  tooltip?: string;
  /** The row's own fields under its name, such as the paid amount. */
  children?: React.ReactNode;
}

interface TotalsRowProps {
  /** The row's name on the card. */
  name: string;
  /** The row's amount, formatted. */
  amount: string;
  amountTestId?: string;
}

type StripeTotalsLabelName =
  | "subtotal"
  | "totalExcludingTax"
  | "total"
  | "amountDue";

interface EditRowsDialogProps {
  /** The dialog's line under its title: which rows repeat or say little. */
  description: React.ReactNode;
  /** The dialog's rows, each a `TotalsRowField`. */
  children: React.ReactNode;
}

interface PaymentRowsProps {
  control: Control<InvoiceData>;
  currency: SupportedCurrencies;
  /** The invoice's number format, resolved against its language. */
  numberFormatLocale: SupportedNumberFormatLocale;
}

interface PaidAmountFieldProps {
  control: Control<InvoiceData>;
  currency: SupportedCurrencies;
}

interface AmountInWordsSourceFieldProps {
  control: Control<InvoiceData>;
  currency: SupportedCurrencies;
  /** The total minus what's been paid, which the words spell out when picked. */
  leftToPay: number;
}

interface NotesFieldProps {
  control: Control<InvoiceData>;
  error: string | undefined;
}

interface PartCardProps {
  part: ClosingPart;
  title: string;
  /** The part's "In PDF" switch; Signatures has one per line instead. */
  headerSwitch?: React.ReactNode;
  /** The field that switch toggles, so the card's fields fade while it's off. */
  visibilityField?: "paymentMethodFieldIsVisible" | "qrCodeIsVisible";
  control: Control<InvoiceData>;
  onRemove: () => void;
  children: React.ReactNode;
}

interface HiddenInPdfFadeProps {
  control: Control<InvoiceData>;
  field: "paymentMethodFieldIsVisible" | "qrCodeIsVisible";
  children: React.ReactNode;
}

interface SignerFieldProps {
  control: Control<InvoiceData>;
  signer: (typeof SIGNERS)[number];
  error: string | undefined;
}
