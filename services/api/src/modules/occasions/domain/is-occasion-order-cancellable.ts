import type { OccasionOrderState } from './occasion-order-state.type';

/** The customer can still cancel the order (with its refund): it is `pending_payment`, `new` or `confirmed` (contract §5.1). */
export function isOccasionOrderCancellable(
  order: Pick<OccasionOrderState, 'status'> | null,
): boolean {
  return (
    order !== null &&
    ['pending_payment', 'new', 'confirmed'].includes(order.status)
  );
}
