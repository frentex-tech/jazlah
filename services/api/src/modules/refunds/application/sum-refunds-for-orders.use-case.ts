import { Inject, Injectable } from '@nestjs/common';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/**
 * What was refunded of each of these orders, succeeded refunds only (pending and failed
 * ones are left out), for the KPIs and customers' spend net of refunds. An order without
 * one is left out of the map.
 */
@Injectable()
export class SumRefundsForOrdersUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'sumSucceededByOrder'>,
  ) {}

  async execute(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    const sums = await this.refunds.sumSucceededByOrder(orderIds);
    return new Map([...sums].map(([orderId, sum]) => [orderId, sum.halalas]));
  }
}
