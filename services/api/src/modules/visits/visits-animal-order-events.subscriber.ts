import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { OnDomainEvent } from '@infra/event-bus/on-domain-event.decorator';
import { buildJobId } from '@infra/queue/build-job-id';
import { DEFAULT_JOB_OPTIONS } from '@infra/queue/default-job-options.constants';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { OrderStatusChangedEvent } from '@modules/orders';
import type { AnimalOrderChange } from './application/animal-order-change.type';

/**
 * Hands a carcass or occasion order's slaughter, delivery, collection, cancel or return to
 * the animal order-events job (animals.md §2.1), keyed by the order and the status, so a
 * repeated event adds one job; the job follows only the order an animal is scheduled with
 * or the occasion order of a linked animal. Other kinds of order and statuses are ignored.
 */
@Injectable()
export class VisitsAnimalOrderEventsSubscriber {
  constructor(
    @InjectQueue(QUEUE_NAMES.visitsAnimalOrderEvents)
    private readonly queue: Queue,
  ) {}

  @OnDomainEvent(OrderStatusChangedEvent)
  async onOrderStatusChanged(event: OrderStatusChangedEvent): Promise<void> {
    const { to } = event;
    if (
      (event.orderType !== 'carcass' && event.orderType !== 'occasion') ||
      (to !== 'preparing' &&
        to !== 'delivered' &&
        to !== 'collected' &&
        to !== 'cancelled' &&
        to !== 'returned')
    )
      return;
    const change: AnimalOrderChange = { orderId: event.orderId, to };
    await this.queue.add('follow-animal-order', change, {
      ...DEFAULT_JOB_OPTIONS,
      jobId: buildJobId('animal-order', event.orderId, to),
    });
  }
}
