import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { CookableDishes, DishKitchenCounts } from '@modules/catalog';

/**
 * What the catalog asks about the dishes kitchens cook (KIT-API-1), from `kitchen_dishes`:
 * which dishes some active kitchen cooks (COOKABLE_DISHES: a cooked product or cook option
 * of any other dish is not offered) and how many kitchens cook each (DISH_KITCHEN_COUNTS,
 * the admin dish's `kitchensCount`). Bound for the catalog by KitchensModule.
 */
@Injectable()
export class KitchenCatalogService
  implements CookableDishes, DishKitchenCounts
{
  constructor(private readonly db: DbContext) {}

  async cookableAmong(
    dishIds: readonly string[],
  ): Promise<ReadonlySet<string>> {
    if (dishIds.length === 0) return new Set();
    try {
      const rows = await this.db.client.kitchenDish.findMany({
        where: { dishId: { in: [...dishIds] }, kitchen: { status: 'active' } },
        select: { dishId: true },
        distinct: ['dishId'],
      });
      return new Set(rows.map((row) => row.dishId));
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async countsOf(
    dishIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    if (dishIds.length === 0) return new Map();
    try {
      const rows = await this.db.client.kitchenDish.groupBy({
        by: ['dishId'],
        where: { dishId: { in: [...dishIds] } },
        _count: { _all: true },
      });
      return new Map(rows.map((row) => [row.dishId, row._count._all]));
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
