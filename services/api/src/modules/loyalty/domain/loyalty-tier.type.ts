import type { LOYALTY_TIERS } from './loyalty-tiers.constants';

export type LoyaltyTier = (typeof LOYALTY_TIERS)[number];
