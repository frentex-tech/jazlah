import {
  toOrderRefundResponse,
  toOrderResponse,
  type Order,
  type OrderResponseDto,
} from '@modules/orders';
import type { RefundView } from '../domain/refund-view.type';

/** The order after cancelling or refunding it, with its refunds. */
export function toCancelledOrderResponse(
  order: Order,
  refunds: readonly RefundView[],
  audience: 'customer' | 'admin',
): OrderResponseDto {
  return {
    ...toOrderResponse(order, audience),
    refunds: refunds.map(toOrderRefundResponse),
  };
}
