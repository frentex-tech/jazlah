/** The limits of a kitchen's fields (contract kitchens.md §2.1); `dailyCapacity` is also a check constraint. */
export const KITCHEN_LIMITS = {
  name: { min: 2, max: 80 },
  city: { min: 2, max: 60 },
  address: { min: 5, max: 200 },
  dailyCapacity: { min: 1, max: 500 },
} as const;
