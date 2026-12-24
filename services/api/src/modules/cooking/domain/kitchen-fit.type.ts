import type { CookingKitchen } from './cooking-kitchen.type';

/** How a kitchen fits a job (contract kitchens.md §5.7, the candidates). */
export type KitchenFit = Readonly<{
  kitchen: CookingKitchen;
  /** Daily capacity less what is booked, never below 0. */
  remaining: number;
  servesZone: boolean;
  cooksDishes: boolean;
  /** Straight-line distance to the delivery address; null without its point. */
  distanceKm: number | null;
  /** Active, serves the zone, cooks the dishes and has room for the job. */
  available: boolean;
}>;
