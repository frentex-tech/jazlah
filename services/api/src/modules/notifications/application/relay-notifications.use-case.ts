import { DEFAULT_JOB_OPTIONS } from '@infra/queue/default-job-options.constants';
import { Inject, Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { OutboxStore } from '@infra/database/outbox-store';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { buildJobId } from '@infra/queue/build-job-id';
import {
  NOTIFICATION_DELIVERIES,
  type NotificationDeliveryRepository,
} from '../domain/ports/notification-delivery.repository.port';
/** Queue envelopes may be removed after failure: the DB retains every pending fact/delivery and owns retry state. Repeated scans are deliberate: DB uniqueness and conditional delivery claims are authoritative. */
@Injectable()
export class RelayNotificationsUseCase {
  constructor(
    private readonly outbox: OutboxStore,
    @Inject(NOTIFICATION_DELIVERIES)
    private readonly deliveries: NotificationDeliveryRepository,
    @InjectQueue(QUEUE_NAMES.notifications) private readonly queue: Queue,
  ) {}
  async execute(): Promise<void> {
    for (const row of await this.outbox.pending(
      'notifications.transactional',
    )) {
      await this.queue.add(
        'materialize',
        { id: row.id },
        {
          ...DEFAULT_JOB_OPTIONS,
          jobId: buildJobId('notification-event', row.id),
          removeOnComplete: true,
          removeOnFail: true,
        },
      );
    }
    for (const id of await this.deliveries.due()) {
      await this.queue.add(
        'send',
        { id },
        {
          ...DEFAULT_JOB_OPTIONS,
          jobId: buildJobId('notification-delivery', id),
          removeOnComplete: true,
          removeOnFail: true,
        },
      );
    }
  }
}
