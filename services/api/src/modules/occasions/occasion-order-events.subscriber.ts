import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { OnDomainEvent } from '@infra/event-bus/on-domain-event.decorator';
import { buildJobId } from '@infra/queue/build-job-id';
import { DEFAULT_JOB_OPTIONS } from '@infra/queue/default-job-options.constants';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { OrderStatusChangedEvent } from '@modules/orders';
import type { OccasionOrderChange } from './application/occasion-order-change.type';

/**
 * Hands an occasion order's cancel, return, delivery or collection to the order-events job
 * (contract §6.4), keyed by the order (`occasion-release`, `occasion-return`, `occasion-fulfil`), so a
 * repeated event adds one job. Other orders and statuses are ignored.
 */
@Injectable()
export class OccasionOrderEventsSubscriber {
  constructor(
    @InjectQueue(QUEUE_NAMES.occasionOrderEvents)
    private readonly queue: Queue,
  ) {}

  @OnDomainEvent(OrderStatusChangedEvent)
  async onOrderStatusChanged(event: OrderStatusChangedEvent): Promise<void> {
    if (event.orderType !== 'occasion') return;
    const { to } = event;
    if (
      to !== 'cancelled' &&
      to !== 'returned' &&
      to !== 'delivered' &&
      to !== 'collected'
    )
      return;
    const change: OccasionOrderChange = {
      orderId: event.orderId,
      from: event.from,
      to,
      actorType: event.actorType,
    };
    await this.queue.add('follow-order', change, {
      ...DEFAULT_JOB_OPTIONS,
      jobId: buildJobId(
        to === 'cancelled'
          ? 'occasion-release'
          : to === 'returned'
            ? 'occasion-return'
            : 'occasion-fulfil',
        event.orderId,
      ),
    });
  }
}
