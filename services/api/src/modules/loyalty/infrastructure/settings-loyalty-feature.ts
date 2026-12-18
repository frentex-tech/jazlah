import { Injectable } from '@nestjs/common';
import { FeatureFlagsService } from '@modules/settings';
import type { LoyaltyFeature } from '../domain/ports/loyalty-feature.port';

/** `LoyaltyFeature`: whether `features.loyalty` is on (the settings module's feature flags). */
@Injectable()
export class SettingsLoyaltyFeature implements LoyaltyFeature {
  constructor(private readonly flags: FeatureFlagsService) {}

  isEnabled(): Promise<boolean> {
    return this.flags.isEnabled('loyalty');
  }
}
