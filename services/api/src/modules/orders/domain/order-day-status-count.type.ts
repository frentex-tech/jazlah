import type { OrderStatus } from './order-status.type';

/** Orders placed on one day of the overview window and now in one status, with their total. */
export type OrderDayStatusCount = Readonly<{
  /** The day, from 0 (the window's first day). */
  dayIndex: number;
  status: OrderStatus;
  orders: number;
  totalHalalas: number;
}>;
