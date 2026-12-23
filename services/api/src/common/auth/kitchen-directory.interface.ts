import type { KitchenSummary } from './kitchen-summary.type';

/**
 * Names the kitchen a kitchen user works for (`GET /v1/kitchen/me`, KIT-API-1). Declared
 * here so the auth module depends on an interface, not on the kitchens module (which
 * imports auth's dependencies); the kitchens module provides it under KITCHEN_DIRECTORY.
 */
export interface KitchenDirectory {
  /** The kitchen; null when there is none, or while the `kitchens` flag is off (D-10). */
  kitchenOf(kitchenId: string): Promise<KitchenSummary | null>;
}
