import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { CoverageService } from '@modules/coverage';
import { COOKING_AUDIT } from '../domain/cooking-audit-actions.constants';
import { assertCookingJobAction } from '../domain/cooking-job.state-machine';
import type { CookingJobStatus } from '../domain/cooking-job-status.type';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';
import type { AdminCookingJobView } from './admin-cooking-job-view.type';
import { CookingJobPresenter } from './cooking-job-presenter';
import { kitchenNeedOf } from './kitchen-need-of';
import { notifyKitchen } from './notify-kitchen';

/**
 * An admin gives a cooking job to a kitchen, or moves it to another (contract kitchens.md
 * §3, §5.7), under the job's lock. Assign: `unassigned` → `assigned`, or `meat_preparing`
 * when the order is already preparing; reassign keeps `assigned` / `meat_preparing`
 * (COOKING_JOB_TRANSITION_NOT_ALLOWED past that or cancelled). Refused in this order:
 * NOT_FOUND (job or kitchen), KITCHEN_PAUSED, KITCHEN_ZONE_NOT_SERVED,
 * KITCHEN_DISH_NOT_COOKED (`details.dishIds`), KITCHEN_FULL (`details: {date,
 * remaining}`: the conditional load update found no room, so two parallel assigns cannot
 * oversell). The new kitchen's day is booked, the old one's freed, the two load rows in
 * ascending kitchenId order (no deadlock between crossed reassigns); audited
 * (`kitchens.job.assigned` / `.reassigned`); `kitchen.job.assigned` to the new kitchen
 * and `kitchen.job.updated` to the old one. ASSUMPTION: assigning the kitchen the job
 * already has answers it unchanged.
 */
@Injectable()
export class AssignCookingJobUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'lockForWrite' | 'update'
    >,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<
      CookingKitchens,
      'findOn' | 'book' | 'free'
    >,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    id: string,
    kitchenId: string,
    adminId: string,
  ): Promise<AdminCookingJobView> {
    return this.transactions.run(async () => {
      const job = await this.jobs.lockForWrite(id);
      if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
      assertCookingJobAction(job.status, 'assign');
      const kitchen = await this.kitchens.findOn(kitchenId, job.dueDate);
      if (kitchen === null) throw new AppError(ErrorCode.NOT_FOUND);
      const previous = job.kitchen;
      if (previous?.id === kitchenId) return this.viewOf(job);
      if (kitchen.status === 'paused')
        throw new AppError(ErrorCode.KITCHEN_PAUSED);
      const need = await kitchenNeedOf(job, this.coverage);
      if (need.zoneId === null || !kitchen.zoneIds.includes(need.zoneId)) {
        throw new AppError(ErrorCode.KITCHEN_ZONE_NOT_SERVED);
      }
      const missing = need.dishIds.filter(
        (dishId) => !kitchen.dishIds.includes(dishId),
      );
      if (missing.length > 0) {
        throw new AppError(ErrorCode.KITCHEN_DISH_NOT_COOKED, {
          details: { dishIds: missing },
        });
      }
      const free = async () => {
        if (previous !== null) {
          await this.kitchens.free(previous.id, job.dueDate, job.quantity);
        }
      };
      // Load rows in ascending kitchenId order, so two crossed reassigns on one day cannot
      // deadlock; a failed booking throws and the rollback undoes an earlier free.
      const freeFirst = previous !== null && previous.id < kitchenId;
      if (freeFirst) await free();
      if (!(await this.kitchens.book(kitchenId, job.dueDate, job.quantity))) {
        // Read after the failed booking: a parallel one may have taken the room meanwhile.
        const latest =
          (await this.kitchens.findOn(kitchenId, job.dueDate)) ?? kitchen;
        throw new AppError(ErrorCode.KITCHEN_FULL, {
          details: {
            date: job.dueDate,
            remaining: Math.max(0, latest.dailyCapacity - latest.booked),
          },
        });
      }
      if (!freeFirst) await free();
      const now = this.clock.now();
      const status: CookingJobStatus =
        job.status !== 'unassigned'
          ? job.status
          : job.order.status === 'preparing'
            ? 'meat_preparing'
            : 'assigned';
      const updated = await this.jobs.update(job.id, {
        status,
        kitchenId,
        assignedBy: 'admin',
        assignedAt: now,
        ...(status === 'meat_preparing' &&
        job.timestamps.meatPreparingAt === null
          ? { meatPreparingAt: now }
          : {}),
      });
      await this.audit.write({
        actorId: adminId,
        ...(previous === null
          ? COOKING_AUDIT.jobAssigned
          : COOKING_AUDIT.jobReassigned),
        entityId: job.id,
        entityLabel: job.order.number,
        metadata: {
          orderId: job.orderId,
          kitchenId,
          kitchenName: kitchen.name.ar,
          ...(previous === null ? {} : { fromKitchenId: previous.id }),
        },
      });
      notifyKitchen(this.realtime, kitchenId, 'assigned', job.id);
      if (previous !== null) {
        notifyKitchen(this.realtime, previous.id, 'updated', job.id);
      }
      return this.viewOf(updated);
    });
  }

  private async viewOf(
    job: Parameters<CookingJobPresenter['admin']>[0][number],
  ): Promise<AdminCookingJobView> {
    const [view] = await this.present.admin([job]);
    if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return view;
  }
}
