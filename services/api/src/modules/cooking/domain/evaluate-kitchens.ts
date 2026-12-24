import type { CookingKitchen } from './cooking-kitchen.type';
import { distanceKm } from './distance-km';
import type { KitchenFit } from './kitchen-fit.type';
import type { KitchenNeed } from './kitchen-need.type';

/**
 * How each kitchen fits a job (contract kitchens.md §3.1), in auto-assignment's order:
 * nearest first (by the unrounded distance; no point: all equal), then the lower booked
 * load, then id. Auto-assignment tries the `available` ones in this order.
 */
export function evaluateKitchens(
  kitchens: readonly CookingKitchen[],
  need: KitchenNeed,
): KitchenFit[] {
  const fits = kitchens.map((kitchen) => {
    const remaining = Math.max(0, kitchen.dailyCapacity - kitchen.booked);
    const servesZone =
      need.zoneId !== null && kitchen.zoneIds.includes(need.zoneId);
    const cooksDishes = need.dishIds.every((id) =>
      kitchen.dishIds.includes(id),
    );
    const distance =
      need.point === null
        ? null
        : distanceKm(need.point, {
            latitude: kitchen.latitude,
            longitude: kitchen.longitude,
          });
    return {
      kitchen,
      remaining,
      servesZone,
      cooksDishes,
      distanceKm: distance,
      available:
        kitchen.status === 'active' &&
        servesZone &&
        cooksDishes &&
        remaining >= need.quantity,
    };
  });
  return fits.sort(
    (a, b) =>
      (a.distanceKm ?? 0) - (b.distanceKm ?? 0) ||
      a.kitchen.booked - b.kitchen.booked ||
      (a.kitchen.id < b.kitchen.id ? -1 : a.kitchen.id > b.kitchen.id ? 1 : 0),
  );
}
