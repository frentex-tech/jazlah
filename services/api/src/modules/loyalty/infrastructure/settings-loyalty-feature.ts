import { Injectable } from '@nestjs/common';
import type { LoyaltyFeature } from '../domain/ports/loyalty-feature.port';

/**
 * `LoyaltyFeature`: whether `features.loyalty` is on.
 *
 * shortcut: always off until the feature-flag settings (JAZ-API-1) merge; then read
 * `features.loyalty` from the settings module here.
 */
@Injectable()
export class SettingsLoyaltyFeature implements LoyaltyFeature {
  isEnabled(): Promise<boolean> {
    return Promise.resolve(false);
  }
}
