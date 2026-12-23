/** Injection token of the AdhaBooking port. */
export const ADHA_BOOKING = Symbol('ADHA_BOOKING');

/**
 * Whether Eid al-Adha products can be bought now (#131, adha contract §1, §2.3): the
 * `adha` flag on, the season active and its phase `early` or `direct`. The catalog
 * cannot import the adha module (adha imports catalog), so adha binds this. While it is
 * not bound, Adha products are hidden.
 */
export interface AdhaBooking {
  isOpen(): Promise<boolean>;
}
