import type { LoyaltyFeature } from '../ports/loyalty-feature.port';

/** LoyaltyFeature fixed on or off (unit tests only). */
export class FixedLoyaltyFeature implements LoyaltyFeature {
  constructor(public enabled = true) {}

  isEnabled(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }
}
