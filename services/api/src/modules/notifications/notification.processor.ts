import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { z } from 'zod';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { MaterializeNotificationUseCase } from './application/materialize-notification.use-case';
import { SendNotificationUseCase } from './application/send-notification.use-case';
@Processor(QUEUE_NAMES.notifications, { concurrency: 2 })
export class NotificationProcessor extends JobProcessor {
  constructor(
    private readonly materialize: MaterializeNotificationUseCase,
    private readonly send: SendNotificationUseCase,
  ) {
    super();
  }
  protected async handle(
    job: Job<unknown>,
    signal: AbortSignal,
  ): Promise<void> {
    const { id } = z.object({ id: z.uuid() }).parse(job.data);
    if (job.name === 'materialize') await this.materialize.execute(id);
    else if (job.name === 'send') await this.send.execute(id, signal);
  }
}
