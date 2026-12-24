import type { OrderAdhaTerms } from './order-adha-terms.type';
import type { Order } from './order.type';
import type { TimeWindow } from './time-window.type';

/**
 * The window an order answers everywhere (#131): an Eid al-Adha order's is its slot's
 * (`adha`, from the season), else the stored one, else an occasion order's request window
 * (`occasion`, #122). A pickup order stores no window (orders_fulfilment_check), so this
 * is the only place an Adha or occasion pickup order gets one.
 */
export function orderWindowOf(
  order: Pick<Order, 'window'>,
  adha: Pick<OrderAdhaTerms, 'slotStart' | 'slotEnd'> | null,
  occasion: TimeWindow | null = null,
): TimeWindow | null {
  return adha === null
    ? (order.window ?? occasion)
    : { start: adha.slotStart, end: adha.slotEnd };
}
