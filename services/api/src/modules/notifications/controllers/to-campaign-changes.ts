import type { CampaignContent } from '../domain/campaign-content.type';
import type { UpdateCampaignDto } from '../dto/update-campaign.dto';
import { toCampaignSegment } from './to-campaign-segment';

/** The fields a create or update body sent, without the ones left out. */
export function toCampaignChanges(
  dto: UpdateCampaignDto,
): Partial<CampaignContent> {
  return {
    ...(dto.titleAr === undefined ? {} : { titleAr: dto.titleAr }),
    ...(dto.titleEn === undefined ? {} : { titleEn: dto.titleEn }),
    ...(dto.bodyAr === undefined ? {} : { bodyAr: dto.bodyAr }),
    ...(dto.bodyEn === undefined ? {} : { bodyEn: dto.bodyEn }),
    ...(dto.segment === undefined
      ? {}
      : { segment: toCampaignSegment(dto.segment) }),
    ...(dto.link === undefined
      ? {}
      : { link: dto.link === null ? null : { ...dto.link } }),
  };
}
