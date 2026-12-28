/**
 * The feature flags (`features.<name>`): each new v1.1 feature ships off and an admin
 * turns it on. Off: its API answers FEATURE_DISABLED and the apps hide its entry points.
 * A name is a contract with the apps: never renamed or reused. A new name also
 * goes in FeatureFlagsResponseDto and UpdateFeatureFlagsDto.
 */
export const FEATURE_FLAGS = [
  'wallet',
  'complaints',
  'charity',
  'loyalty',
  'campaigns',
  'staffRoles',
  'vendorStories',
  'cancellation',
  'ratings',
  'finance',
  'content',
  'occasions',
  'kitchens',
  'adha',
  'feed',
  'chat',
  'visits',
] as const;
