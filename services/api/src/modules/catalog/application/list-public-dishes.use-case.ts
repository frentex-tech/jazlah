import { Inject, Injectable, Optional } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import type { Dish } from '../domain/dish.type';
import {
  COOKABLE_DISHES,
  type CookableDishes,
} from '../domain/ports/cookable-dishes.port';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
import { assertKitchensEnabled } from './assert-kitchens-enabled';

/**
 * The dish chips of the public catalog (KIT-API-1, contract §5.5): the active dishes some
 * active kitchen cooks that at least one public, available `cooked` product is, by
 * Arabic name; not paged (a short list admins keep). FEATURE_DISABLED while kitchens are
 * off; none while no kitchens module says which dishes are cooked.
 */
@Injectable()
export class ListPublicDishesUseCase {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Optional()
    @Inject(COOKABLE_DISHES)
    private readonly cookable: CookableDishes | null = null,
  ) {}

  async execute(): Promise<Dish[]> {
    await assertKitchensEnabled(this.flags);
    const found = await this.dishes.listWithPublicProducts();
    if (found.length === 0 || this.cookable === null) {
      return [];
    }
    const cooked = await this.cookable.cookableAmong(
      found.map((dish) => dish.id),
    );
    return found.filter((dish) => cooked.has(dish.id));
  }
}
