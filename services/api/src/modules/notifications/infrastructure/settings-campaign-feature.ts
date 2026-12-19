import { Injectable } from '@nestjs/common';
import { FeatureFlagsService } from '@modules/settings';
import type { CampaignFeature } from '../domain/ports/campaign-feature.port';

/** `CampaignFeature`: whether `features.campaigns` is on (the settings module's feature flags). */
@Injectable()
export class SettingsCampaignFeature implements CampaignFeature {
  constructor(private readonly flags: FeatureFlagsService) {}

  isEnabled(): Promise<boolean> {
    return this.flags.isEnabled('campaigns');
  }
}
