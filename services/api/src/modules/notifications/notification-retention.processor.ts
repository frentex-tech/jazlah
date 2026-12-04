import { Inject } from '@nestjs/common';
import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import {
  NOTIFICATION_DELIVERIES,
  type NotificationDeliveryRepository,
} from './domain/ports/notification-delivery.repository.port';

@Processor(QUEUE_NAMES.notificationRetention)
export class NotificationRetentionProcessor extends JobProcessor {
  constructor(
    @Inject(NOTIFICATION_DELIVERIES)
    private readonly deliveries: NotificationDeliveryRepository,
  ) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.deliveries.purge();
  }
}
