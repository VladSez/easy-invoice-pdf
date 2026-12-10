import type { FieldError } from "react-hook-form";

import { formatAmount } from "@/app/(main)/(app)/utils/format-amount";
import { formatMoneyForTemplate } from "@/app/(main)/(app)/utils/format-money-for-template";
import type {
  InvoiceData,
  InvoiceItemData,
  SupportedCurrencies,
  SupportedNumberFormatLocale,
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
