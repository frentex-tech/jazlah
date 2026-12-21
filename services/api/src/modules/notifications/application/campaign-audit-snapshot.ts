import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import type { Campaign } from '../domain/campaign.type';

/** A campaign's fields for its audit entry: its texts, status and the time it is sent at. */
export function campaignAuditSnapshot(campaign: Campaign): AuditSnapshot {
  return {
    titleAr: campaign.titleAr,
    titleEn: campaign.titleEn,
    bodyAr: campaign.bodyAr,
    bodyEn: campaign.bodyEn,
    status: campaign.status,
    scheduledAt: campaign.scheduledAt?.toISOString() ?? null,
  };
}
