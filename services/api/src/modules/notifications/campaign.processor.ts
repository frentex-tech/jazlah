import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RunDueCampaignsUseCase } from './application/run-due-campaigns.use-case';
@Processor(QUEUE_NAMES.campaigns)
export class CampaignProcessor extends JobProcessor {
  constructor(private readonly runDue: RunDueCampaignsUseCase) {
    super();
  }
  protected async handle(
    _job: Job<unknown>,
    signal: AbortSignal,
  ): Promise<void> {
    await this.runDue.execute(signal);
  }
}
