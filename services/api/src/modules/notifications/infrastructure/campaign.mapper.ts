import type { Campaign as CampaignRow } from '@infra/database/generated/prisma/client';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Campaign } from '../domain/campaign.type';
import type { CampaignContent } from '../domain/campaign-content.type';
import type { CampaignSegment } from '../domain/campaign-segment.type';
import type { CampaignLink } from '../domain/campaign-link.type';
import { CAMPAIGN_STATUSES } from '../domain/campaign-statuses.constants';
import { CAMPAIGN_TIERS } from '../domain/campaign-tiers.constants';
import { CAMPAIGN_LINK_KINDS } from '../domain/campaign-link-kinds.constants';

/** The columns a campaign's content is stored in. */
export function toCampaignColumns(content: CampaignContent) {
  const { segment, link } = content;
  return {
    titleAr: content.titleAr,
    titleEn: content.titleEn,
    bodyAr: content.bodyAr,
    bodyEn: content.bodyEn,
    segmentKind: segment.kind,
    segmentDays: segment.kind === 'ordered_within_days' ? segment.days : null,
    segmentTier: segment.kind === 'loyalty_tier' ? segment.tier : null,
    segmentCity: segment.kind === 'city' ? segment.city : null,
    linkKind: link?.kind ?? null,
    linkId: link?.id ?? null,
  };
}

/** A row as a campaign; a value the check constraints should have kept out is INTERNAL_ERROR. */
export function toCampaign(row: CampaignRow): Campaign {
  const status = CAMPAIGN_STATUSES.find((value) => value === row.status);
  if (status === undefined) throw new AppError(ErrorCode.INTERNAL_ERROR);
  return {
    id: row.id,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    bodyAr: row.bodyAr,
    bodyEn: row.bodyEn,
    segment: toSegment(row),
    link: toCampaignLink(row.linkKind, row.linkId),
    status,
    scheduledAt: row.scheduledAt,
    sentAt: row.sentAt,
    createdAt: row.createdAt,
  };
}

/** A stored deep link, or null without one. */
export function toCampaignLink(
  kind: string | null,
  id: string | null,
): CampaignLink | null {
  const linkKind = CAMPAIGN_LINK_KINDS.find((value) => value === kind);
  return linkKind === undefined || id === null ? null : { kind: linkKind, id };
}

function toSegment(row: CampaignRow): CampaignSegment {
  switch (row.segmentKind) {
    case 'all':
    case 'never_ordered':
      return { kind: row.segmentKind };
    case 'ordered_within_days':
      if (row.segmentDays !== null)
        return { kind: row.segmentKind, days: row.segmentDays };
      break;
    case 'city':
      if (row.segmentCity !== null)
        return { kind: row.segmentKind, city: row.segmentCity };
      break;
    case 'loyalty_tier': {
      const tier = CAMPAIGN_TIERS.find((value) => value === row.segmentTier);
      if (tier !== undefined) return { kind: row.segmentKind, tier };
      break;
    }
  }
  throw new AppError(ErrorCode.INTERNAL_ERROR);
}
