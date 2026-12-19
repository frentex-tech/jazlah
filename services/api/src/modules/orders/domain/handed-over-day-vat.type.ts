/** Orders delivered or collected in one whole day from a window's start (`dayIndex` from 0), with their totals and VAT. */
export type HandedOverDayVat = Readonly<{
  dayIndex: number;
  orders: number;
  totalHalalas: number;
  vatHalalas: number;
}>;
