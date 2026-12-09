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
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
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
 * Net, tax and the invoice total, the total large since it's the number that's paid. The
 * Stripe template gets its own card, which lists the rows its PDF prints.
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

  if (template === "stripe") {
    return (
      <StripeTotalsCard
        control={control}
        netAmount={formatMoney(sumOf("netAmount"))}
        vatAmount={formatMoney(sumOf("vatAmount"))}
        total={formatMoney(total)}
        // the PDF prints "Total excluding tax" and the tax rows only for a numeric rate
        hasTaxRate={items.some((item) => {
          return isNumericTaxRate(item.vat);
        })}
        taxLabelText={taxLabelText}
        totalError={totalError}
      />
    );
  }

  return (
    <div>
      <dl className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 pb-1 text-sm tabular-nums">
        <PaymentRowsHeader control={control} />
        <div className="flex min-h-9 items-center justify-between gap-3">
          <dt className="text-slate-500">Net</dt>
          <dd data-testid="totalNetAmount">
            {formatMoney(sumOf("netAmount"))}
          </dd>
        </div>
        <div className="flex min-h-9 items-center justify-between gap-3">
          {/* wraps, so a long unbroken tax name can't push its amount out */}
          <dt className="min-w-0 text-slate-500 [overflow-wrap:anywhere]">
            {taxLabelText}
          </dt>
          <dd className="shrink-0" data-testid="totalVatAmount">
            {formatMoney(sumOf("vatAmount"))}
          </dd>
        </div>
        <div className="flex min-h-12 items-center justify-between gap-3 border-t border-slate-200">
          {/* the PDF's "To pay" (or "Amount Due"), renamed from here */}
          {/* takes the row's free width, so the label doesn't shrink to a letter */}
          <dt className="min-w-0 flex-1 font-semibold">
            <PdfLabelMenu
              control={control}
              target="amountDue"
              className="text-[13px] font-medium"
            />
          </dt>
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
function PaymentRowsHeader({ control }: PaymentRowsProps) {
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
      <PaymentRowsDialog control={control} />
    </div>
  );
}

/**
 * The default template's "Edit rows": the amount to pay and the lines the PDF prints under
 * it ("Paid", "Left to pay", "Amount in words"), each with its rename chip and, but for the
 * amount to pay, an "In PDF" switch.
 */
function PaymentRowsDialog({ control }: PaymentRowsProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-me-2 gap-1.5 text-[13px] font-normal text-slate-700"
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Edit rows
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-md sm:max-w-md"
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
          <DialogDescription>
            Paid always reads 0.00, and Left to pay repeats the total.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-1.5 text-sm">
          <TotalsRowField
            name={<PdfLabelMenu control={control} target="amountDue" />}
            control={control}
          />
          {PAYMENT_ROWS.map((row) => {
            return (
              <TotalsRowField
                key={row.target}
                name={<PdfLabelMenu control={control} target={row.target} />}
                control={control}
                visibilityField={row.visibilityField}
                switchName={row.uiName}
              />
            );
          })}
        </ul>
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
 * The Stripe template's totals, as short as the default template's: the subtotal, the tax
 * and the amount due. "Edit rows" opens the one place for every totals row the PDF prints:
 * each one's name, and a switch that leaves it out ("Total excluding tax" and "Total"
 * always repeat another amount, and the subtotal and tax rows aren't needed on every
 * invoice).
 */
function StripeTotalsCard({
  control,
  netAmount,
  vatAmount,
  total,
  hasTaxRate,
  taxLabelText,
  totalError,
}: StripeTotalsCardProps) {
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
  const labels = useStripeTotalsLabels(control);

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
    <div>
      <dl className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 pb-1 text-sm tabular-nums">
        <div className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-200">
          {/* only worth saying while rows are off */}
          <p className="text-xs text-slate-500">
            {hiddenRowCount > 0
              ? `${hiddenRowCount} ${hiddenRowCount === 1 ? "row" : "rows"} left out of the PDF`
              : null}
          </p>
          <StripeTotalsRowsDialog control={control} hasTaxRate={hasTaxRate} />
        </div>
        <StripeTotalsRow
          name={labels.subtotal}
          amount={netAmount}
          amountTestId="totalNetAmount"
        />
        <StripeTotalsRow
          name={taxLabelText}
          amount={vatAmount}
          amountTestId="totalVatAmount"
        />
        <div className="flex min-h-12 items-center justify-between gap-3 border-t border-slate-200">
          <dt className="min-w-0 font-medium [overflow-wrap:anywhere]">
            {labels.amountDue}
          </dt>
          <dd className="shrink-0 text-lg font-bold" data-testid="total">
            {total}
          </dd>
        </div>
      </dl>
      {totalError ? <ErrorMessage>{totalError}</ErrorMessage> : null}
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
  const labels = useStripeTotalsLabels(control);
  // the tax switch follows the tax's name as it's renamed here
  const taxLabelText = useWatch({ control, name: "taxLabelText" }) || "VAT";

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
        className="max-w-md sm:max-w-md"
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
          <DialogDescription>
            {hasTaxRate
              ? `${labels.totalExcludingTax} repeats ${labels.subtotal}, and ${labels.total} repeats ${labels.amountDue}.`
              : `${labels.total} repeats ${labels.amountDue}.`}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-1.5 text-sm">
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
                  <PdfLabelMenu control={control} target="totalExcludingTax" />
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
                tooltip="One row for each tax rate."
              />
            </>
          ) : null}
          <TotalsRowField
            name={<PdfLabelMenu control={control} target="total" />}
            control={control}
            visibilityField="stripeTotalRowIsVisible"
            switchName="Total"
          />
          <TotalsRowField
            name={
              <PdfLabelMenu
                control={control}
                target="amountDue"
                uiLabel="Amount Due"
              />
            }
            control={control}
          />
        </ul>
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
}: TotalsRowFieldProps) {
  return (
    <li className="flex min-h-9 items-center justify-between gap-3">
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
    </li>
  );
}

/** One row of the Stripe totals card: its name and its amount. */
function StripeTotalsRow({ name, amount, amountTestId }: StripeTotalsRowProps) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3">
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
 * The Stripe totals rows' names as the PDF prints them: the typed one, or the PDF
 * language's default, which `defaults` also gives for the fields' placeholders.
 */
function useStripeTotalsLabels(control: Control<InvoiceData>) {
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

  return {
    defaults,
    subtotal: subtotalLabel?.trim() || defaults.subtotal,
    totalExcludingTax:
      totalExcludingTaxLabel?.trim() || defaults.totalExcludingTax,
    total: totalLabel?.trim() || defaults.total,
    amountDue: amountDueLabel?.trim() || defaults.amountDue,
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

interface StripeTotalsCardProps {
  control: Control<InvoiceData>;
  /** The items' net amounts added up, formatted: the PDF's "Subtotal". */
  netAmount: string;
  /** The items' tax amounts added up, formatted. */
  vatAmount: string;
  /** The invoice total, formatted: the PDF's "Total" and amount due. */
  total: string;
  /** Whether any item has a numeric tax rate, without which the PDF prints no tax rows. */
  hasTaxRate: boolean;
  taxLabelText: string;
  totalError: string | undefined;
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
}

interface StripeTotalsRowProps {
  /** The row's name as the PDF prints it. */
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

interface PaymentRowsProps {
  control: Control<InvoiceData>;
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
