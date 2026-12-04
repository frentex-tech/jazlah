import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RelayNotificationsUseCase } from './application/relay-notifications.use-case';
@Processor(QUEUE_NAMES.notificationMaintenance)
export class NotificationMaintenanceProcessor extends JobProcessor {
  constructor(private readonly relay: RelayNotificationsUseCase) {
    super();
  }
  protected async handle(): Promise<void> {
    await this.relay.execute();
  }
}
