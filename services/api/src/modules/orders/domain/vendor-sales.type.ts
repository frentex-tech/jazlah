/** A store's sales over the overview window: its orders that count as sales and their total. */
export type VendorSales = Readonly<{
  vendorId: string;
  salesHalalas: number;
  orders: number;
}>;
