import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ExpireCharityHoldsUseCase } from './application/expire-charity-holds.use-case';

/** Ends the share holds whose payment did not finish (each under its locks, so a retry is harmless). */
@Processor(QUEUE_NAMES.charityMaintenance)
export class CharityMaintenanceProcessor extends JobProcessor {
  constructor(private readonly expire: ExpireCharityHoldsUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.expire.execute();
  }
}
