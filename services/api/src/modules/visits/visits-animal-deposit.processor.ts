import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ExpireAnimalDepositsUseCase } from './application/expire-animal-deposits.use-case';
import { SendAnimalDepositRefundsUseCase } from './application/send-animal-deposit-refunds.use-case';

/** The deposit pay window and the deposit refunds (animals.md §7): each step rechecks under its locks or keys, so a retry is harmless. */
@Processor(QUEUE_NAMES.visitsAnimalDepositExpiry)
export class VisitsAnimalDepositProcessor extends JobProcessor {
  constructor(
    private readonly expire: ExpireAnimalDepositsUseCase,
    private readonly refunds: SendAnimalDepositRefundsUseCase,
  ) {
    super();
  }

  protected async handle(_job: Job, signal: AbortSignal): Promise<void> {
    await this.expire.execute(signal);
    await this.refunds.execute(signal);
  }
}
