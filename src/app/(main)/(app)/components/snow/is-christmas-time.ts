/** The last day of January with Christmas decorations up. */
const LAST_DAY_IN_JANUARY = 10;

/**
 * Whether the Christmas decorations are up: in December and until January 10, on the
 * visitor's own clock. The snow itself lasts through January, see `useSnow`.
 */
export function isChristmasTime(date: Date) {
  const month = date.getMonth();

  return month === 11 || (month === 0 && date.getDate() <= LAST_DAY_IN_JANUARY);
}
