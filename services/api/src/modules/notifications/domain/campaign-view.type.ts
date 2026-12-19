import type { Campaign } from './campaign.type';
import type { CampaignStats } from './campaign-stats.type';
/** A campaign with its reach so far. */
export type CampaignView = Readonly<{
  campaign: Campaign;
  stats: CampaignStats;
}>;
