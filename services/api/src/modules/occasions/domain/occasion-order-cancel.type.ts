/** The customer's cancel of a request's order, with its refund (`OccasionOrderDesk.cancelForCustomer`). */
export type OccasionOrderCancel = Readonly<{
  orderId: string;
  userId: string;
  /** Kept on the order and in its history. */
  note: string;
  /** `card`: back to the cards as far as they take it, the rest to the wallet; `wallet`: all to the wallet. */
  refundTo: 'card' | 'wallet';
  idempotencyKey: string;
}>;
