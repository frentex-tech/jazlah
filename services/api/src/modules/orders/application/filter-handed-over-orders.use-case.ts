import { Inject, Injectable } from '@nestjs/common';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';

/**
 * Those of these orders ever delivered or collected: the orders whose output VAT the VAT
 * report counted, so whose refunds give VAT back (finance, QA M-8). Reads only.
 */
@Injectable()
export class FilterHandedOverOrdersUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: Pick<OrderStatsRepository, 'handedOverAmong'>,
  ) {}

  async execute(orderIds: readonly string[]): Promise<ReadonlySet<string>> {
    return new Set(await this.stats.handedOverAmong(orderIds));
  }
}
