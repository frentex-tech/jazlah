import type { CampaignView } from '../domain/campaign-view.type';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';

export function toCampaignResponse({
  campaign,
  stats,
}: CampaignView): CampaignResponseDto {
  const { segment } = campaign;
  return {
    id: campaign.id,
    titleAr: campaign.titleAr,
    titleEn: campaign.titleEn,
    bodyAr: campaign.bodyAr,
    bodyEn: campaign.bodyEn,
    segment: {
      kind: segment.kind,
      days: segment.kind === 'ordered_within_days' ? segment.days : null,
      tier: segment.kind === 'loyalty_tier' ? segment.tier : null,
      city: segment.kind === 'city' ? segment.city : null,
    },
    link: campaign.link === null ? null : { ...campaign.link },
    status: campaign.status,
    scheduledAt: campaign.scheduledAt,
    sentAt: campaign.sentAt,
    stats: { ...stats },
    createdAt: campaign.createdAt,
  };
}
