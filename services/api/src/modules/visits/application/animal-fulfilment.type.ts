import type { FULFILMENT_METHODS } from '@modules/orders';

/** How and on which day a scheduled animal is received; no slot (animals.md §4.3, C14). */
export type AnimalFulfilment = Readonly<{
  method: (typeof FULFILMENT_METHODS)[number];
  addressId: string | null;
  /** A Riyadh `yyyy-MM-dd` day. */
  date: string;
}>;
