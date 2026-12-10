import type { FieldError } from "react-hook-form";

import { calculateDiscountAmount } from "@/app/(main)/(app)/components/invoice-form/utils/calculate-item-totals";
import { formatAmount } from "@/app/(main)/(app)/utils/format-amount";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import { formatDiscountPercent } from "@/app/(main)/(app)/utils/item-discount";
import {
  type InvoiceData,
  type InvoiceItemData,
  type SupportedCurrencies,
  type SupportedNumberFormatLocale,
  parseDiscountValue,
} from "@/app/schema";

interface GetCollapsedItemLineArgs {
  /** The item's quantity, as the form holds it: a number input may give back a string. */
  amount: InvoiceItemData["amount"] | string;
  /** The item's unit, such as "hours"; left out of the line when empty. */
  unit: string | undefined;
  /** The item's unit price, as the form holds it. */
  netPrice: InvoiceItemData["netPrice"] | string;
  /** The item's tax rate: a number from 0 to 100, or text such as "NP". */
  vat: InvoiceItemData["vat"] | string;
  /** The invoice's name for the tax, such as "VAT" or "GST". */
  taxLabelText: string;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
}

/**
 * The line under a collapsed item's name: "6 hours × €45.00 · VAT 23%". It says how the
 * gross amount beside the name came about, so the item can be checked without opening it.
 */
export function getCollapsedItemLine({
  amount,
  unit,
  netPrice,
  vat,
  taxLabelText,
  currency,
  numberFormatLocale,
  template,
}: GetCollapsedItemLineArgs) {
  const quantity = formatAmount({
    amount: Number(amount) || 0,
    numberFormatLocale,
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });

  const price = formatMoneyForTemplate({
    amount: Number(netPrice) || 0,
    currency,
    numberFormatLocale,
    template,
  });

  const trimmedUnit = unit?.trim();
  const quantityWithUnit = trimmedUnit
    ? `${quantity} ${trimmedUnit}`
    : quantity;

  // a number is a rate; anything else ("NP", "zw") is printed as typed
  const vatText = String(vat).trim();
  const isRate = vatText !== "" && Number.isFinite(Number(vatText));
  const tax = isRate
    ? `${taxLabelText} ${vatText}%`
    : `${taxLabelText} ${vatText}`;

  return vatText
    ? `${quantityWithUnit} × ${price} · ${tax}`
    : `${quantityWithUnit} × ${price}`;
}

interface GetCollapsedItemDiscountArgs {
  /** Whether the discount is a percentage of the line or a fixed amount. */
  discountType: InvoiceItemData["discountType"];
  /** The discount as the form holds it: a number input may give back a string. */
  discountValue: InvoiceItemData["discountValue"] | string;
  /** The item's own name for the discount; "Discount" when empty. */
  discountLabel: string | undefined;
  /** The money the discount takes off the line, as the totals last calculated it. */
  discountAmount: InvoiceItemData["discountAmount"];
  /** The item's quantity, as the form holds it, to check `discountAmount` is current. */
  amount: InvoiceItemData["amount"] | string;
  /** The item's unit price, as the form holds it, to check `discountAmount` is current. */
  netPrice: InvoiceItemData["netPrice"] | string;
  currency: SupportedCurrencies;
  numberFormatLocale: SupportedNumberFormatLocale;
  template: InvoiceData["template"];
}

/**
 * The discount line under a collapsed item's line, in three parts: the name ("Discount", or
 * the item's own label), the rate ("10%", or `null` for a fixed amount) and what it takes
 * off ("−€200.00"). They are kept apart so a long label can be cut short without losing the
 * rate or the amount. `null` when the discount takes nothing off, so an item without one
 * shows no line.
 *
 * Also `null` while `discountAmount` lags behind the fields: the totals don't recalculate
 * while any item on the invoice has an error, so a just-removed discount would otherwise
 * read "Discount 0% · −€200.00" until that other item is fixed.
 */
export function getCollapsedItemDiscount({
  discountType,
  discountValue,
  discountLabel,
  discountAmount,
  amount,
  netPrice,
  currency,
  numberFormatLocale,
  template,
}: GetCollapsedItemDiscountArgs) {
  // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- the form may hold a string here at runtime
  const takenOff = Number(discountAmount) || 0;
  if (takenOff <= 0) return null;

  // the same line `calculateItemTotals` works the discount out from
  const lineAmount = Number(
    ((Number(amount) || 0) * (Number(netPrice) || 0)).toFixed(2),
  );
  const currentTakenOff = calculateDiscountAmount({
    item: { discountType, discountValue },
    lineAmount,
  });
  if (currentTakenOff !== takenOff) return null;

  const label = discountLabel?.trim() || "Discount";
  const money = `−${formatMoneyForTemplate({
    amount: takenOff,
    currency,
    numberFormatLocale,
    template,
  })}`;

  if (discountType !== "percentage")
    return { label, rate: null, amount: money };

  const rate = formatDiscountPercent({
    value: parseDiscountValue(discountValue),
    numberFormatLocale,
  });

  return { label, rate, amount: money };
}

/**
 * Every validation message in one item's errors, in field order, so a collapsed item can
 * list what needs fixing without being opened. Nested errors (custom column values) count.
 */
export function getItemErrorMessages(itemErrors: unknown): string[] {
  if (!itemErrors || typeof itemErrors !== "object") return [];

  if (isFieldError(itemErrors)) return [itemErrors.message];

  const messages = Object.values(itemErrors).flatMap((value) => {
    return getItemErrorMessages(value);
  });

  // two custom columns can fail with the same message; list it once
  return [...new Set(messages)];
}

function isFieldError(
  value: object,
): value is FieldError & { message: string } {
  return "message" in value && typeof value.message === "string";
}
