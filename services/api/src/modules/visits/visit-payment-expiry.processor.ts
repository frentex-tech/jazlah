import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ExpireVisitPaymentsUseCase } from './application/expire-visit-payments.use-case';

/** Expires visit bookings whose fee was not paid in time (locked and checked again, so a retry is harmless). */
@Processor(QUEUE_NAMES.visitPaymentExpiry)
export class VisitPaymentExpiryProcessor extends JobProcessor {
  constructor(private readonly run: ExpireVisitPaymentsUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.run.execute();
  }
}
