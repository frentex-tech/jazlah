export const CAMPAIGN_FEATURE = Symbol('CAMPAIGN_FEATURE');

/** Whether the `campaigns` feature flag is on: the kill switch, so nothing is pushed while it is off. */
export interface CampaignFeature {
  isEnabled(): Promise<boolean>;
}
