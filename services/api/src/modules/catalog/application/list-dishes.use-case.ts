import { Inject, Injectable, Optional } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  DISH_KITCHEN_COUNTS,
  type DishKitchenCounts,
} from '../domain/ports/dish-kitchen-counts.port';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
import { assertKitchensEnabled } from './assert-kitchens-enabled';
import type { DishView } from './dish-view.type';
import { toDishViews } from './to-dish-views';

/**
 * The dishes for admins (KIT-API-1, contract §5.1), by Arabic name, optionally only
 * active or inactive ones, with their kitchen counts. FEATURE_DISABLED while kitchens
 * are off.
 */
@Injectable()
export class ListDishesUseCase {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Optional()
    @Inject(DISH_KITCHEN_COUNTS)
    private readonly counts: DishKitchenCounts | null = null,
  ) {}

  async execute(
    filter: Readonly<{ isActive?: boolean }>,
    page: PageRequest,
  ): Promise<Page<DishView>> {
    await assertKitchensEnabled(this.flags);
    const found = await this.dishes.list(filter, page);
    return {
      items: await toDishViews(found.items, this.counts),
      nextCursor: found.nextCursor,
    };
  }
}
