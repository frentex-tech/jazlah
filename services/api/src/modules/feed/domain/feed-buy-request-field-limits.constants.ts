/** feed.md §4.5: the ranges of a buy request's fields. */
export const FEED_BUY_REQUEST_FIELD_LIMITS = {
  quantity: { min: 1, max: 1_000_000 },
  unitWeightKg: { min: 1, max: 2000 },
  budgetHalalasPerUnit: { min: 1, max: 100_000_000 },
  city: { min: 2, max: 50 },
  notes: { max: 500 },
} as const;
