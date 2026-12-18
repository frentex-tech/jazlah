import type { OrderRefund } from '../domain/order-refund.type';
import type { OrderRefundResponseDto } from './dto/order-refund-response.dto';

export function toOrderRefundResponse(
  refund: OrderRefund,
): OrderRefundResponseDto {
  return {
    id: refund.id,
    amountHalalas: refund.amount.halalas,
    destination: refund.destination,
    status: refund.status,
    reason: refund.reason,
    createdAt: refund.createdAt,
    overdue: refund.overdue,
  };
}
