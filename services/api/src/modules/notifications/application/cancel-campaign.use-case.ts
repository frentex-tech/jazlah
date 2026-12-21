import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { campaignAuditSnapshot } from './campaign-audit-snapshot';
import { CAMPAIGN_AUDIT_ACTIONS } from '../domain/campaign-audit-actions.constants';
import { CampaignStateMachine } from '../domain/campaign.state-machine';
import type { Campaign } from '../domain/campaign.type';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/** An admin cancels a scheduled campaign. NOT_FOUND; CAMPAIGN_NOT_CANCELLABLE unless scheduled. Audited. */
@Injectable()
export class CancelCampaignUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(actorId: string, id: string, ip: string | null): Promise<Campaign> {
    return this.transactions.run(async () => {
      const campaign = await this.campaigns.lockForWrite(id);
      if (campaign === null) throw new AppError(ErrorCode.NOT_FOUND);
      const saved = await this.campaigns.save(
        CampaignStateMachine.cancel(campaign),
      );
      await this.audit.write({
        actorId,
        action: CAMPAIGN_AUDIT_ACTIONS.cancelled,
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
