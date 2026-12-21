import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { campaignAuditSnapshot } from './campaign-audit-snapshot';
import { CAMPAIGN_AUDIT_ACTIONS } from '../domain/campaign-audit-actions.constants';
import {
  CAMPAIGN_LINKS,
  type CampaignLinks,
} from '../domain/ports/campaign-links.port';
import { assertCampaignLink } from './assert-campaign-link';
import type { Campaign } from '../domain/campaign.type';
import type { CampaignContent } from '../domain/campaign-content.type';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/** An admin writes a campaign draft; nothing is sent until SendCampaignUseCase. Audited. */
@Injectable()
export class CreateCampaignUseCase {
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
    content: CampaignContent,
    ip: string | null,
  ): Promise<Campaign> {
    await assertCampaignLink(content.link, this.links);
    return this.transactions.run(async () => {
      const campaign = await this.campaigns.create(content);
      await this.audit.write({
        actorId,
        action: CAMPAIGN_AUDIT_ACTIONS.created,
        entity: 'campaign',
        entityId: campaign.id,
        entityLabel: campaign.titleAr,
        before: null,
        after: campaignAuditSnapshot(campaign),
        ip,
      });
      return campaign;
    });
  }
}
