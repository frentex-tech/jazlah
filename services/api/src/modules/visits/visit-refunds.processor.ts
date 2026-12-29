import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { SendVisitRefundsUseCase } from './application/send-visit-refunds.use-case';

/** Sends the visit fee card refunds waiting for the provider (safe to repeat). */
@Processor(QUEUE_NAMES.visitRefunds)
export class VisitRefundsProcessor extends JobProcessor {
  constructor(private readonly run: SendVisitRefundsUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.run.execute();
  }
}
