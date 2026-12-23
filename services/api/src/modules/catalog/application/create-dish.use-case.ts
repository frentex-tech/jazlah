import { Inject, Injectable, Optional } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { CATALOG_AUDIT } from '../domain/catalog-audit-actions.constants';
import type { NewDish } from '../domain/new-dish.type';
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
 * An admin adds a dish (KIT-API-1, contract §5.1): FEATURE_DISABLED while kitchens are
 * off, DISH_NAME_TAKEN for a name already used (`details.field`). Audited
 * `catalog.dish.created`. One statement, so no transaction.
 */
@Injectable()
export class CreateDishUseCase {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Optional()
    @Inject(DISH_KITCHEN_COUNTS)
    private readonly counts: DishKitchenCounts | null = null,
  ) {}

  async execute(
    input: Readonly<{ actorId: string; dish: NewDish }>,
  ): Promise<DishView> {
    await assertKitchensEnabled(this.flags);
    const dish = await this.dishes.create(input.dish);
    await this.audit.write({
      actorId: input.actorId,
      ...CATALOG_AUDIT.dishCreated,
      entityId: dish.id,
    });
    const [view] = await toDishViews([dish], this.counts);
    return view;
  }
}
