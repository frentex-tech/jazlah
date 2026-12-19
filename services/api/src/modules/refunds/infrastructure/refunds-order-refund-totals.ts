import { Inject, Injectable } from '@nestjs/common';
import type { OrderRefundTotals } from '@modules/orders';
import { SumRefundsForOrdersUseCase } from '../application/sum-refunds-for-orders.use-case';

/** The orders module's `OrderRefundTotals` on this module's succeeded refunds. */
@Injectable()
export class RefundsOrderRefundTotals implements OrderRefundTotals {
  constructor(
    @Inject(SumRefundsForOrdersUseCase)
    private readonly sums: Pick<SumRefundsForOrdersUseCase, 'execute'>,
  ) {}

  refundedOf(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    return this.sums.execute(orderIds);
  }
}
