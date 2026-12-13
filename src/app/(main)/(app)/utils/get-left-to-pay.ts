/**
 * What's left to pay of an invoice: its total minus what's already been paid, rounded to
 * the cent and never below zero, so paying more than the total reads as nothing left.
 *
 * Both values can still be text while the form holds them as typed ("5000" from a number
 * field), and an invoice saved before the paid amount existed has none, which means
 * nothing paid.
 */
export function getLeftToPay({ total, paidAmount }: GetLeftToPayArgs) {
  const totalAmount = readAmount(total);
  const paid = readAmount(paidAmount);

  return Math.max(0, Math.round((totalAmount - paid) * 100) / 100);
}

/** A typed or saved amount as a number, with anything unreadable as zero. */
export function readAmount(value: unknown) {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount : 0;
}

interface GetLeftToPayArgs {
  /** The invoice total, the amount to pay. */
  total: number | string | undefined;
  /** What's already been paid; missing or empty means nothing. */
  paidAmount: number | string | undefined;
}
