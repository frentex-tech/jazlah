import { Inject, Injectable } from '@nestjs/common';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';
/** Orders awaiting the store across all delivery days. */
@Injectable()
export class CountWaitingOrdersUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: OrderStatsRepository,
  ) {}
  execute(vendorId: string) {
    return this.stats.waitingOrders(vendorId);
  }
}
