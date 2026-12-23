const HOUR_MS = 60 * 60 * 1000;

/** When a quote made at `now` expires: `quoteValidityHours` later, for automatic and admin quotes alike. */
export function quoteExpiryFrom(now: Date, quoteValidityHours: number): Date {
  return new Date(now.getTime() + quoteValidityHours * HOUR_MS);
}
