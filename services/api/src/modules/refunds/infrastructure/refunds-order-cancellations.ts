import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  canCancelWithRefund,
  type Order,
  type OrderCancellations,
  type OrderRefund,
  type OrderRefundable,
  ReadOrderAdhaTermsUseCase,
} from '@modules/orders';
import { FeatureFlagsService } from '@modules/settings';
import { ListOrderRefundsUseCase } from '../application/list-order-refunds.use-case';
import { ReadRefundableUseCase } from '../application/read-refundable.use-case';
import { isAdhaCancelOpen } from '../domain/is-adha-cancel-open';

/**
 * The orders module's `OrderCancellations` on this module's refunds, what is refundable,
 * the `cancellation` flag and, for a customer's Eid al-Adha order, its `cancelUntil`.
 */
@Injectable()
export class RefundsOrderCancellations implements OrderCancellations {
  constructor(
    @Inject(ListOrderRefundsUseCase)
    private readonly refunds: Pick<ListOrderRefundsUseCase, 'execute'>,
    private readonly flags: FeatureFlagsService,
    @Inject(ReadRefundableUseCase)
    private readonly refundable: Pick<ReadRefundableUseCase, 'execute'>,
    @Inject(ReadOrderAdhaTermsUseCase)
    private readonly adhaTerms: Pick<ReadOrderAdhaTermsUseCase, 'execute'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async canCancel(order: Order, actor: 'customer' | 'admin'): Promise<boolean> {
    if (
      !canCancelWithRefund(order, actor) ||
      !(await this.flags.isEnabled('cancellation'))
    )
      return false;
    if (actor === 'admin') return true;
    return isAdhaCancelOpen(
      await this.adhaTerms.execute(order),
      this.clock.now(),
    );
  }

  refundsOf(orderId: string): Promise<OrderRefund[]> {
    return this.refunds.execute(orderId);
  }

  async refundableOf(order: Order): Promise<OrderRefundable> {
    const { total, card } = await this.refundable.execute(order);
    return { total, card };
  }
}
