// Loyalty for the admin (the dashboard part of LOY-MOB-1, #174), as the generated client types them (LOY-API-1, #497).
// Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export type LoyaltySettings = Schemas['LoyaltySettingsResponseDto'];
export type LoyaltySummary = Schemas['LoyaltySummaryResponseDto'];
export type RuleKey = keyof Required<Schemas['UpdateLoyaltySettingsDto']>;
export type LoyaltyTiers = Schemas['LoyaltyTiersResponseDto'];
/** UpdateLoyaltyTiersDto's bounds (points earned in the last 365 days); platinum must also be above gold. */
export const TIER_BOUNDS = { goldTierPoints: [1, 10_000_000], platinumTierPoints: [1, 10_000_000] } as const satisfies Record<keyof LoyaltyTiers, readonly [number, number]>;

/** The tiers to send, or each bad field (`aboveGold`: platinum not above gold). */
export function readTiers(draft: Record<keyof LoyaltyTiers, string>): { value: LoyaltyTiers; errors?: undefined } | { value?: undefined; errors: Partial<Record<keyof LoyaltyTiers, 'required' | 'range' | 'aboveGold'>> } {
  const r = readRules(draft, TIER_BOUNDS);
  if (r.errors) return { errors: r.errors };
  return r.value.platinumTierPoints > r.value.goldTierPoints ? { value: r.value } : { errors: { platinumTierPoints: 'aboveGold' } };
}

/** UpdateLoyaltySettingsDto's bounds, in the order of the «قواعد الكسب» card (352:34455). */
export const RULES = {
  pointsPerRiyal: [0, 100],
  storyPublishedPoints: [0, 100_000],
  ratingPoints: [0, 100_000],
  charityContributionPoints: [0, 100_000],
  halalasPerPoint: [1, 100],
  expiryDays: [30, 3650],
  minimumRedeemPoints: [1, 1_000_000],
  maxRedeemPercent: [1, 100],
  referralPoints: [0, 100_000],
} as const satisfies Record<RuleKey, readonly [number, number]>;

/** Whole numbers within bounds: the settings to send, or each bad field. Empty or not a whole number is `required`. */
export function readRules<K extends string>(draft: Record<K, string>, bounds: Record<K, readonly [number, number]>) {
  const out = {} as Record<K, number>;
  const errors: Partial<Record<K, 'required' | 'range'>> = {};
  for (const k of Object.keys(bounds) as K[]) {
    const v = draft[k].trim();
    const [min, max] = bounds[k];
    if (!/^\d+$/.test(v)) errors[k] = 'required';
    else if (Number(v) < min || Number(v) > max) errors[k] = 'range';
    else out[k] = Number(v);
  }
  return Object.keys(errors).length ? { errors } : { value: out };
}
