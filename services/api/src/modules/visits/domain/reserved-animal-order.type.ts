/** An animal's current schedule order, as its views show it (animals.md §3.1 `order`, B4). */
export type ReservedAnimalOrder = Readonly<{
  id: string;
  number: string;
  /** An order status (`ORDER_STATUSES`). */
  status: string;
  /** A Riyadh `yyyy-MM-dd` day. */
  fulfilmentDate: string;
  /** The payment window's end while `pending_payment`; else null. */
  expiresAt: Date | null;
}>;
