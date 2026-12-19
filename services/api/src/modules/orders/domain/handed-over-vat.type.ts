/** Orders delivered or collected on one Riyadh day (`yyyy-MM-dd`), with their totals and VAT as charged. */
export type HandedOverVat = Readonly<{
  date: string;
  orders: number;
  totalHalalas: number;
  vatHalalas: number;
}>;
