/** The loyalty rules (FR-ADM-13). */
export type LoyaltySettings = Readonly<{
  pointsPerRiyal: number;
  halalasPerPoint: number;
  minimumRedeemPoints: number;
  maxRedeemPercent: number;
  expiryDays: number;
  storyPublishedPoints: number;
  ratingPoints: number;
  referralPoints: number;
  charityContributionPoints: number;
  /** Points earned in the last 12 months that reach gold (silver needs none). */
  goldTierPoints: number;
  /** Points earned in the last 12 months that reach platinum; above `goldTierPoints`. */
  platinumTierPoints: number;
}>;
