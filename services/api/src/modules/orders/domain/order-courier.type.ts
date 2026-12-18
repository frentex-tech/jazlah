/** The courier delivering an order, as an admin or the store recorded them. */
export type OrderCourier = Readonly<{
  name: string;
  /** E.164. */
  phone: string;
}>;
