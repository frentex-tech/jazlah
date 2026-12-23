import type { CookingDay } from '../cooking-day.type';

/** Injection token of the CookSchedule port. */
export const COOK_SCHEDULE = Symbol('COOK_SCHEDULE');

/**
 * When cooked food can arrive (KIT-API-1: the public `cookReadyDate`, `readyInMinutes`
 * and `cookAvailability`). The catalog cannot import scheduling or settings (they load
 * orders, which load catalog), so this is bound outside it: by the kitchens module, from
 * `SchedulingService.availableDays` (JAZLA's vendor, delivery, order type `cooked`) and
 * the operations settings. While it is not bound those fields are null.
 */
export interface CookSchedule {
  /** As of now. */
  cookingDay(): Promise<CookingDay>;
}
