import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CATALOG_AUDIT } from '../domain/catalog-audit-actions.constants';
import type { DishChanges } from '../domain/dish-changes.type';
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
 * An admin changes a dish (KIT-API-1, contract §5.1): any of its fields, the others
 * kept. FEATURE_DISABLED while kitchens are off, NOT_FOUND for no such dish,
 * DISH_NAME_TAKEN for a name another dish uses. Audited `catalog.dish.updated` in the same transaction. A dish
 * switched off stops its cook options and cooked products being offered (offeredCooking).
 */
@Injectable()
export class UpdateDishUseCase {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Optional()
    @Inject(DISH_KITCHEN_COUNTS)
    private readonly counts: DishKitchenCounts | null = null,
  ) {}

  async execute(
    input: Readonly<{ actorId: string; dishId: string; changes: DishChanges }>,
  ): Promise<DishView> {
    await assertKitchensEnabled(this.flags);
    const dish = await this.transactions.run(async () => {
      const updated = await this.dishes.update(input.dishId, input.changes);
      if (updated === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      await this.audit.write({
        actorId: input.actorId,
        ...CATALOG_AUDIT.dishUpdated,
        entityId: updated.id,
      });
      return updated;
    });
    const [view] = await toDishViews([dish], this.counts);
    return view;
  }
}
