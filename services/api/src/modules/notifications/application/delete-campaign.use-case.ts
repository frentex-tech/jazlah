import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { campaignAuditSnapshot } from './campaign-audit-snapshot';
import { CAMPAIGN_AUDIT_ACTIONS } from '../domain/campaign-audit-actions.constants';
import { CampaignStateMachine } from '../domain/campaign.state-machine';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/** An admin deletes a draft. NOT_FOUND, CAMPAIGN_NOT_EDITABLE once scheduled. Audited. */
@Injectable()
export class DeleteCampaignUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(actorId: string, id: string, ip: string | null): Promise<void> {
    return this.transactions.run(async () => {
      const campaign = await this.campaigns.lockForWrite(id);
      if (campaign === null) throw new AppError(ErrorCode.NOT_FOUND);
      CampaignStateMachine.assertDraft(campaign);
      await this.campaigns.delete(id);
      await this.audit.write({
        actorId,
        action: CAMPAIGN_AUDIT_ACTIONS.deleted,
        entity: 'campaign',
        entityId: id,
        entityLabel: campaign.titleAr,
        before: campaignAuditSnapshot(campaign),
        after: null,
        ip,
      });
    });
  }
}
