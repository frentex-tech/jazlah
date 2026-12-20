import { Inject, Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { buildJobId } from '@infra/queue/build-job-id';
import { DEFAULT_JOB_OPTIONS } from '@infra/queue/default-job-options.constants';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CAMPAIGN_BATCH_SIZE } from '../domain/campaign-batch-size.constants';
import { campaignQuietWaitMinutes } from '../domain/campaign-quiet-hours';
import { CampaignStateMachine } from '../domain/campaign.state-machine';
import {
  CAMPAIGN_AUDIENCE,
  type CampaignAudience,
} from '../domain/ports/campaign-audience.port';
import {
  CAMPAIGN_FEATURE,
  type CampaignFeature,
} from '../domain/ports/campaign-feature.port';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';
import { resolveCampaignAudience } from '../domain/resolve-campaign-audience';

/** Batches one run takes per campaign before handing over to the next scan. */
const BATCHES_PER_RUN = 20;

/**
 * The campaign job (every 30 s): outside the quiet hours and while `features.campaigns`
 * is on (the kill switch: off leaves scheduled campaigns waiting and pauses a sending one
 * between batches, both resuming when it is back on), starts each due scheduled
 * campaign (audience snapshot into `campaign_recipients`, under its row lock) and sends
 * batches of CAMPAIGN_BATCH_SIZE recipients, each one transaction, until none is pending
 * (then `sent`). Consent is checked again per batch: a customer who withdrew it after the
 * snapshot is skipped (no_consent), one no longer reachable (blocked, deleted, staff) too
 * (unreachable), as is one who already had a campaign that Riyadh day
 * (daily_cap); neither fails the job. A run stopped by the quiet hours, a shutdown or BATCHES_PER_RUN
 * resumes on a later scan. Safe beside a retry of itself: the row lock and the status
 * decide, and each recipient is taken once. Deliveries are enqueued after their commit;
 * one lost there is still sent by the relay's scan.
 */
@Injectable()
export class RunDueCampaignsUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
    @Inject(CAMPAIGN_AUDIENCE) private readonly audience: CampaignAudience,
    @Inject(CAMPAIGN_FEATURE) private readonly feature: CampaignFeature,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @InjectQueue(QUEUE_NAMES.notifications)
    private readonly queue: Pick<Queue, 'add'>,
  ) {}

  async execute(signal: AbortSignal): Promise<void> {
    if (this.quiet() || !(await this.feature.isEnabled())) return;
    for (const id of await this.campaigns.due(this.clock.now())) {
      if (!(await this.start(id))) continue;
      for (let batch = 0; batch < BATCHES_PER_RUN; batch += 1) {
        if (
          signal.aborted ||
          this.quiet() ||
          (batch > 0 && !(await this.feature.isEnabled()))
        )
          return;
        const more = await this.sendBatch(id);
        if (!more) break;
      }
    }
  }

  private quiet(): boolean {
    return (
      campaignQuietWaitMinutes(RiyadhCalendar.minuteOfDay(this.clock.now())) > 0
    );
  }

  /** True when the campaign is sending (started now or before). */
  private start(id: string): Promise<boolean> {
    return this.transactions.run(async () => {
      const campaign = await this.campaigns.lockForWrite(id);
      if (campaign === null) return false;
      const started = CampaignStateMachine.start(campaign);
      if (started === null) return campaign.status === 'sending';
      await this.campaigns.addRecipients(
        id,
        await resolveCampaignAudience(
          this.audience,
          campaign.segment,
          this.clock.now(),
        ),
      );
      await this.campaigns.save(started);
      return true;
    });
  }

  /** True while recipients remain pending. */
  private async sendBatch(id: string): Promise<boolean> {
    const now = this.clock.now();
    const result = await this.transactions.run(async () => {
      const campaign = await this.campaigns.lockForWrite(id);
      if (campaign?.status !== 'sending') return null;
      const batch = await this.campaigns.deliverBatch(
        campaign,
        RiyadhCalendar.dateOf(now),
        CAMPAIGN_BATCH_SIZE,
        (userIds) => this.audience.screen(userIds),
      );
      const finished = batch.more
        ? null
        : CampaignStateMachine.finish(campaign, now);
      if (finished !== null) await this.campaigns.save(finished);
      return batch;
    });
    if (result === null) return false;
    for (const deliveryId of result.deliveryIds) {
      await this.queue.add(
        'send',
        { id: deliveryId },
        {
          ...DEFAULT_JOB_OPTIONS,
          jobId: buildJobId('notification-delivery', deliveryId),
          removeOnComplete: true,
          removeOnFail: true,
        },
      );
    }
    return result.more;
  }
}
