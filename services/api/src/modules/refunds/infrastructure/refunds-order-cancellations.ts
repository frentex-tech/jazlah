import { Inject, Injectable } from '@nestjs/common';
import {
  canCancelWithRefund,
  type Order,
  type OrderCancellations,
  type OrderRefund,
} from '@modules/orders';
import { FeatureFlagsService } from '@modules/settings';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/** The orders module's `OrderCancellations` on this module's refunds and the `cancellation` flag. */
@Injectable()
export class RefundsOrderCancellations implements OrderCancellations {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listOf'>,
    private readonly flags: FeatureFlagsService,
  ) {}

  async canCancel(order: Order): Promise<boolean> {
    return (
      canCancelWithRefund(order, 'customer') &&
      (await this.flags.isEnabled('cancellation'))
    );
  }

  refundsOf(orderId: string): Promise<OrderRefund[]> {
    return this.refunds.listOf(orderId);
  }
}
