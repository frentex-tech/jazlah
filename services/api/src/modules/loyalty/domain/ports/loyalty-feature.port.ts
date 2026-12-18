export const LOYALTY_FEATURE = Symbol('LOYALTY_FEATURE');

/** Whether the `loyalty` feature flag is on: points are earned only then. */
export interface LoyaltyFeature {
  isEnabled(): Promise<boolean>;
}
