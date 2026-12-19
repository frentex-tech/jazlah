import { Inject, Injectable } from '@nestjs/common';
import type { OrderReference } from '../domain/order-reference.type';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';

/** The number and total of each of these orders, by id; an unknown id is left out. Reads only (the points history). */
@Injectable()
export class GetOrderReferencesUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: Pick<OrderStatsRepository, 'referencesOf'>,
  ) {}

  async execute(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, OrderReference>> {
    const unique = [...new Set(orderIds)];
    const rows =
      unique.length === 0 ? [] : await this.stats.referencesOf(unique);
    return new Map(rows.map((row) => [row.id, row]));
  }
}
