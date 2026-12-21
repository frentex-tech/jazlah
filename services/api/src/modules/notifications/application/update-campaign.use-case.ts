import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { campaignAuditSnapshot } from './campaign-audit-snapshot';
import { CAMPAIGN_AUDIT_ACTIONS } from '../domain/campaign-audit-actions.constants';
import {
  CAMPAIGN_LINKS,
  type CampaignLinks,
} from '../domain/ports/campaign-links.port';
import { assertCampaignLink } from './assert-campaign-link';
import { CampaignStateMachine } from '../domain/campaign.state-machine';
import type { Campaign } from '../domain/campaign.type';
import type { CampaignContent } from '../domain/campaign-content.type';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/** An admin changes a draft (only the fields given). NOT_FOUND, CAMPAIGN_NOT_EDITABLE once scheduled. Audited. */
@Injectable()
export class UpdateCampaignUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CAMPAIGN_LINKS) private readonly links: CampaignLinks,
  ) {}

  async execute(
    actorId: string,
    id: string,
    changes: Partial<CampaignContent>,
    ip: string | null,
  ): Promise<Campaign> {
    await assertCampaignLink(changes.link, this.links);
    return this.transactions.run(async () => {
      const campaign = await this.campaigns.lockForWrite(id);
      if (campaign === null) throw new AppError(ErrorCode.NOT_FOUND);
      const saved = await this.campaigns.save(
        CampaignStateMachine.edit(campaign, changes),
      );
      await this.audit.write({
        actorId,
        action: CAMPAIGN_AUDIT_ACTIONS.updated,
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
