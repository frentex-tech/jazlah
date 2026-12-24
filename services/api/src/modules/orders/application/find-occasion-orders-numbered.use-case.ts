import { Inject, Injectable } from '@nestjs/common';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';

/**
 * The ids of up to `limit` occasion orders whose number ends with the typed text
 * (`JZ-270104-0007`, `jz-270104-0007` or `0007`; Latin digits), newest first; none for
 * text without a digit, which no order number ends with. Reads only (the occasions queue search).
 */
@Injectable()
export class FindOccasionOrdersNumberedUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: Pick<
      OrderStatsRepository,
      'occasionOrdersNumbered'
    >,
  ) {}

  async execute(text: string, limit: number): Promise<readonly string[]> {
    const typed = text.trim();
    return /\d/.test(typed)
      ? this.stats.occasionOrdersNumbered(typed, limit)
      : [];
  }
}
