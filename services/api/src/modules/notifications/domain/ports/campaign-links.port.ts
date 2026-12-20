import type { CampaignLink } from '../campaign-link.type';

export const CAMPAIGN_LINKS = Symbol('CAMPAIGN_LINKS');

/** What a campaign may link to (the catalog module). */
export interface CampaignLinks {
  /** Whether the link opens something a customer can see: a published product, or an active category. */
  exists(link: CampaignLink): Promise<boolean>;
}
