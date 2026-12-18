import type { CampaignFeature } from '../ports/campaign-feature.port';

/** CampaignFeature fixed on or off (unit tests only). */
export class FixedCampaignFeature implements CampaignFeature {
  constructor(public enabled = true) {}

  isEnabled(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }
}
