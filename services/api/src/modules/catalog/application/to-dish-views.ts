import type { Dish } from '../domain/dish.type';
import type { DishKitchenCounts } from '../domain/ports/dish-kitchen-counts.port';
import type { DishView } from './dish-view.type';

/** The dishes with their kitchen counts, one read; 0 for each while no kitchens module counts. */
export async function toDishViews(
  dishes: readonly Dish[],
  counts: DishKitchenCounts | null,
): Promise<DishView[]> {
  const byDish =
    counts === null || dishes.length === 0
      ? new Map<string, number>()
      : await counts.countsOf(dishes.map((dish) => dish.id));
  return dishes.map((dish) => ({
    dish,
    kitchensCount: byDish.get(dish.id) ?? 0,
  }));
}
