/** Bounds on a dish (kitchens contract §2.1; the counts and cost have check constraints). */
export const DISH_LIMITS = {
  nameMinLength: 2,
  nameMaxLength: 60,
  minServesPeople: 1,
  maxServesPeople: 200,
  maxCostHalalas: 10_000_000,
} as const;
