import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { ReadDishesUseCase } from '@modules/catalog';
import { CoverageService } from '@modules/coverage';
import type { Order } from '@modules/orders';
import { COOKING_AUDIT } from '../domain/cooking-audit-actions.constants';
import type { CookingJob } from '../domain/cooking-job.type';
import type { CookingJobItem } from '../domain/cooking-job-item.type';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { AssignBestKitchenUseCase } from './assign-best-kitchen.use-case';
import { dueAtOf } from './due-at-of';
import { kitchenNeedOf } from './kitchen-need-of';
import { notifyKitchen } from './notify-kitchen';

/**
 * Makes the cooking job of an order being confirmed (D-5), in the confirming transaction
 * under the order lock: only while the `kitchens` flag is on, for an order with at least
 * one cooked line (a cook option or a `cooked` product, D-7; whatever its type, Adha
 * included); the items are those lines, with the
 * dish's servings and cost × quantity. Then auto-assigns it (§3.1): `assigned` (audited
 * as the system, `kitchen.job.assigned` to the kitchen) or `unassigned` (the admin alert
 * counts it). Nothing when the order already has a job.
 */
@Injectable()
export class CreateCookingJobUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'create' | 'findOfOrder'>,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(ReadDishesUseCase)
    private readonly dishes: Pick<ReadDishesUseCase, 'execute'>,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
    @Inject(AssignBestKitchenUseCase)
    private readonly assignBest: Pick<AssignBestKitchenUseCase, 'execute'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(order: Order): Promise<CookingJob | null> {
    // A cooking line (D-2, D-7): a cook option's dish, else a `cooked` product's own dish.
    const cooked = order.items.flatMap((item) => {
      const cook = item.names.cook ?? item.names.dish;
      return cook === null ? [] : [{ item, cook }];
    });
    if (cooked.length === 0 || !(await this.flags.isEnabled('kitchens'))) {
      return null;
    }
    if ((await this.jobs.findOfOrder(order.id)) !== null) {
      return null;
    }
    const dishes = new Map(
      (
        await this.dishes.execute([
          ...new Set(cooked.map(({ cook }) => cook.id)),
        ])
      ).map((dish) => [dish.id, dish]),
    );
    const items = cooked.map(({ item, cook }): CookingJobItem => {
      const dish = dishes.get(cook.id);
      // Dishes are never deleted (only switched off), so a cooked line always has one.
      if (dish === undefined) throw new AppError(ErrorCode.CONFLICT);
      return {
        orderItemId: item.id,
        dishId: dish.id,
        dishName: cook.name,
        quantity: item.quantity,
        servings: dish.servesPeople * item.quantity,
        dishCost: dish.cost.multiply(item.quantity),
        notes: item.notes,
      };
    });
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const dueDate = order.fulfilmentDate;
    const kitchen = await this.assignBest.execute(
      await kitchenNeedOf(
        {
          order: { location: order.address?.location ?? null },
          items,
          quantity,
        },
        this.coverage,
      ),
      dueDate,
    );
    const job = await this.jobs.create({
      orderId: order.id,
      kitchenId: kitchen?.id ?? null,
      status: kitchen === null ? 'unassigned' : 'assigned',
      assignedBy: kitchen === null ? null : 'auto',
      assignedAt: kitchen === null ? null : this.clock.now(),
      dueAt: dueAtOf(dueDate, order.window),
      dueDate,
      quantity,
      items,
    });
    if (kitchen !== null) {
      await this.audit.write({
        actorId: null,
        ...COOKING_AUDIT.jobAssigned,
        entityId: job.id,
        entityLabel: order.number,
        metadata: {
          orderId: order.id,
          kitchenId: kitchen.id,
          kitchenName: kitchen.name.ar,
          assignedBy: 'auto',
        },
      });
      notifyKitchen(this.realtime, kitchen.id, 'assigned', job.id);
    }
    return job;
  }
}
