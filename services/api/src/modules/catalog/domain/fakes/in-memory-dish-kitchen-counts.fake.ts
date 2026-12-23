import type { DishKitchenCounts } from '../ports/dish-kitchen-counts.port';

/** How many kitchens cook each dish, as a test sets them in `counts`. */
export class InMemoryDishKitchenCounts implements DishKitchenCounts {
  counts = new Map<string, number>();

  countsOf(dishIds: readonly string[]): Promise<ReadonlyMap<string, number>> {
    return Promise.resolve(
      new Map(
        dishIds.flatMap((id) => {
          const count = this.counts.get(id);
          return count === undefined ? [] : [[id, count] as const];
        }),
      ),
    );
  }
}
