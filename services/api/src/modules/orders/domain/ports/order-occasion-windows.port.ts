import type { TimeWindow } from '../time-window.type';

/** Injection token of the OrderOccasionWindows port. */
export const ORDER_OCCASION_WINDOWS = Symbol('ORDER_OCCASION_WINDOWS');

/** The windows of the occasion requests orders come from: bound by the occasions module (it imports this one). */
export interface OrderOccasionWindows {
  /** The request's event window; null when no request has this id. */
  windowOf(requestId: string): Promise<TimeWindow | null>;
}
