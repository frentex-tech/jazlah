/**
 * An Eid al-Adha order's slot and the customer's cancel deadline (contract §4.6):
 * `cancelUntil` = the slot's start on its day in Riyadh − the season's `cancelUntilHoursBefore`.
 */
export type OrderAdhaTerms = Readonly<{
  slotId: string;
  /** `HH:mm`, Riyadh. */
  slotStart: string;
  /** `HH:mm`, Riyadh. */
  slotEnd: string;
  cancelUntil: Date;
}>;
