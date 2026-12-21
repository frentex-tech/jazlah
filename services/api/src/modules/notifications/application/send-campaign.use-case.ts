import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { campaignAuditSnapshot } from './campaign-audit-snapshot';
import { CAMPAIGN_AUDIT_ACTIONS } from '../domain/campaign-audit-actions.constants';
import { campaignQuietWaitMinutes } from '../domain/campaign-quiet-hours';
import { CampaignStateMachine } from '../domain/campaign.state-machine';
import type { Campaign } from '../domain/campaign.type';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/**
 * An admin sends a draft now or at `scheduledAt`; a time in the quiet hours (23:00–09:00
 * Riyadh) moves to 09:00. The batch job starts it once due. VALIDATION_FAILED on
 * `scheduledAt` (`inFuture`) for a time not after now; NOT_FOUND; CAMPAIGN_NOT_EDITABLE
 * unless a draft. Audited.
 */
@Injectable()
export class SendCampaignUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    actorId: string,
    id: string,
    scheduledAt: Date | null,
    ip: string | null,
  ): Promise<Campaign> {
    const now = this.clock.now();
    if (scheduledAt !== null && scheduledAt <= now) {
      const details: FieldError[] = [
        { field: 'scheduledAt', constraints: ['inFuture'] },
      ];
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    }
    const wanted = scheduledAt ?? now;
    const wait = campaignQuietWaitMinutes(RiyadhCalendar.minuteOfDay(wanted));
    // Moved out of the quiet hours: exactly 09:00:00, not 09:00 plus the seconds of `wanted`.
    const at =
      wait === 0
        ? wanted
        : new Date(
            Math.floor(wanted.getTime() / 60_000) * 60_000 + wait * 60_000,
          );
    return this.transactions.run(async () => {
      const campaign = await this.campaigns.lockForWrite(id);
      if (campaign === null) throw new AppError(ErrorCode.NOT_FOUND);
      const saved = await this.campaigns.save(
        CampaignStateMachine.schedule(campaign, at),
      );
      await this.audit.write({
        actorId,
        action: CAMPAIGN_AUDIT_ACTIONS.scheduled,
        entity: 'campaign',
        entityId: id,
        entityLabel: saved.titleAr,
        before: campaignAuditSnapshot(campaign),
        after: campaignAuditSnapshot(saved),
        ip,
      });
      return saved;
    });
  }
}
