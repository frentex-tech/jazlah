/** How another module names an order: its number and what it came to. */
export type OrderReference = Readonly<{
  id: string;
  number: string;
  /** The order total, VAT included, in halalas. */
  totalHalalas: number;
}>;
