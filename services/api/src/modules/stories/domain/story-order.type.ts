/** What a story needs to know of the order it is posted for. */
export type StoryOrder = Readonly<{
  id: string;
  number: string;
  vendorId: string;
  /** An order status (ORDER_STATUSES in the orders module). */
  status: string;
  /** The customer's name as on the order. */
  customerName: string;
}>;
