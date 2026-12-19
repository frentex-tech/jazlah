import type { CampaignLink } from './campaign-link.type';
import type { CampaignSegment } from './campaign-segment.type';
/** What an admin writes on a draft. */
export type CampaignContent = Readonly<{
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  segment: CampaignSegment;
  link: CampaignLink | null;
}>;
