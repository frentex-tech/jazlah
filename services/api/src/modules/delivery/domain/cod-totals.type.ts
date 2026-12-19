/** Cash collected by couriers in a window, and the part in a settled COD settlement. */
export type CodTotals = Readonly<{
  shipments: number;
  collectedHalalas: number;
  settledHalalas: number;
}>;
