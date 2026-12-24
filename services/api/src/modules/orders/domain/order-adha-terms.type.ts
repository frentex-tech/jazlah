/**
 * An Eid al-Adha order's slot and the customer's cancel deadline (contract §4.6):
 * `cancelUntil` = the slot's start on its day in Riyadh − `cancelHoursBefore` (the order's,
 * fixed when placed; else the season's now).
 */
export type OrderAdhaTerms = Readonly<{
  slotId: string;
  /** `HH:mm`, Riyadh. */
  slotStart: string;
  /** `HH:mm`, Riyadh. */
  slotEnd: string;
  cancelUntil: Date;
  /** The hours `cancelUntil` is before the slot's start. */
  cancelHoursBefore: number;
}>;
