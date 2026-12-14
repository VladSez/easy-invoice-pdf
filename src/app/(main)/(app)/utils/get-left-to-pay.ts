/**
 * What's left to pay of an invoice: its total minus what's already been paid, never below
 * zero, so paying more than the total reads as nothing left.
 *
 * Both amounts are rounded to the cent first, the way the PDF prints them, so the three
 * printed lines always add up: a total of 1.005 prints as 1.01 and leaves 1.01 to pay, and
 * a payment of 0.005 prints as 0.01 and takes 0.01 off.
 *
 * Both values can still be text while the form holds them as typed ("5000" from a number
 * field), and an invoice saved before the paid amount existed has none, which means
 * nothing paid.
 */
export function getLeftToPay({ total, paidAmount }: GetLeftToPayArgs) {
  const totalInCents = roundToCents(readAmount(total));
  const paidInCents = roundToCents(readAmount(paidAmount));

  return Math.max(0, roundToCents(totalInCents - paidInCents));
}

/** A typed or saved amount as a number, with anything unreadable as zero. */
export function readAmount(value: unknown) {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount : 0;
}

/**
 * An amount rounded to the cent as the PDF's number formatter rounds it. `Intl` rounds the
 * decimal the amount was written as, so 1.005 becomes 1.01, where `Math.round(x * 100)`
 * works on the binary value just under it and gives 1.00.
 */
function roundToCents(amount: number) {
  return Number(CENTS_FORMAT.format(amount));
}

/** Plain digits with at most two decimals, for reading back as a number. */
const CENTS_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  useGrouping: false,
});

interface GetLeftToPayArgs {
  /** The invoice total, the amount to pay. */
  total: number | string | undefined;
  /** What's already been paid; missing or empty means nothing. */
  paidAmount: number | string | undefined;
}
