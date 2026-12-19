import type { CAMPAIGN_LINK_KINDS } from './campaign-link-kinds.constants';
/** A deep link a campaign's push and inbox item open. */
export type CampaignLink = Readonly<{
  kind: (typeof CAMPAIGN_LINK_KINDS)[number];
  id: string;
}>;
