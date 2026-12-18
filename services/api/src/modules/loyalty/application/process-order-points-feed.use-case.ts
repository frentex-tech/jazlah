import { Inject, Injectable } from '@nestjs/common';
import {
  ORDER_POINTS_FEED,
  type OrderPointsFeed,
} from '../domain/ports/order-points-feed.port';
import { ApplyOrderPointsUseCase } from './apply-order-points.use-case';

/** Applies every pending order event of the feed, oldest first; a failure stops the batch and the next run retries it. */
@Injectable()
export class ProcessOrderPointsFeedUseCase {
  constructor(
    @Inject(ORDER_POINTS_FEED) private readonly feed: OrderPointsFeed,
    private readonly apply: ApplyOrderPointsUseCase,
  ) {}

  async execute(): Promise<void> {
    for (const event of await this.feed.pending())
      await this.apply.execute(event);
  }
}
