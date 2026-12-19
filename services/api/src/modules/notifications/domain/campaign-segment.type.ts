import type { CAMPAIGN_TIERS } from './campaign-tiers.constants';
/** Who a campaign goes to, narrowed further than "every reachable customer". */
export type CampaignSegment =
  | Readonly<{ kind: 'all' }>
  | Readonly<{ kind: 'ordered_within_days'; days: number }>
  | Readonly<{ kind: 'never_ordered' }>
  | Readonly<{ kind: 'loyalty_tier'; tier: (typeof CAMPAIGN_TIERS)[number] }>
  | Readonly<{ kind: 'city'; city: string }>;
