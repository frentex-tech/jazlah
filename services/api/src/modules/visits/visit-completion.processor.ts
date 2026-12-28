import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CompleteVisitBookingsUseCase } from './application/complete-visit-bookings.use-case';

/** Completes checked-in visits and marks missed ones no-show (each re-checked under its lock). */
@Processor(QUEUE_NAMES.visitCompletion)
export class VisitCompletionProcessor extends JobProcessor {
  constructor(private readonly run: CompleteVisitBookingsUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.run.execute();
  }
}
