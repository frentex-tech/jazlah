import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { NotifyOccasionBalanceDueUseCase } from './application/notify-occasion-balance-due.use-case';

/** Sends the balance-due notices and marks unpaid balances overdue (keyed and conditional, so a retry is harmless). */
@Processor(QUEUE_NAMES.occasionBalanceDue)
export class OccasionBalanceDueProcessor extends JobProcessor {
  constructor(private readonly notify: NotifyOccasionBalanceDueUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.notify.execute();
  }
}
