/** Orders handed over (delivered or collected) on one day of the window, by the day they were due. */
export type OrderDeliveryDayCount = Readonly<{
  /** The day of the hand-over, from 0 (the window's first day). */
  dayIndex: number;
  /** The order's fulfilment day, `yyyy-MM-dd` (Riyadh). */
  fulfilmentDate: string;
  orders: number;
}>;
