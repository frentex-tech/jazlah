import {
  toOrderRefundResponse,
  toOrderResponse,
  type Order,
  type OrderResponseDto,
} from '@modules/orders';
import type { RefundRecord } from '../domain/refund-record.type';

/** The order after cancelling it, with its refunds. */
export function toCancelledOrderResponse(
  order: Order,
  refunds: readonly RefundRecord[],
  audience: 'customer' | 'admin',
): OrderResponseDto {
  return {
    ...toOrderResponse(order, audience),
    refunds: refunds.map(toOrderRefundResponse),
  };
}
