import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { CoverageService } from '@modules/coverage';
import { LockOrderUseCase, RescheduleOrderUseCase } from '@modules/orders';
import { COOKING_AUDIT } from '../domain/cooking-audit-actions.constants';
import { MEAT_AT_KITCHEN_STATUSES } from '../domain/meat-at-kitchen-statuses.constants';
import {
  assertCookingJobAction,
  cookingJobOnAssign,
} from '../domain/cooking-job.state-machine';
import type { CookingJob } from '../domain/cooking-job.type';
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
import { AssignBestKitchenUseCase } from './assign-best-kitchen.use-case';
import { cookingRescheduleRequestOf } from './cooking-reschedule-request-of';
import { dueAtOf } from './due-at-of';
import { isAdhaOrder } from './is-adha-order';
import { FindKitchenDaysUseCase } from './find-kitchen-days.use-case';
import { kitchenNeedOf } from './kitchen-need-of';
import { notifyKitchen } from './notify-kitchen';

/**
 * An admin moves a cooking job, and its order, to another Riyadh day (contract
 * kitchens.md §3, §5.7), in one transaction: the order's lock, then the job's.
 * COOKING_JOB_TRANSITION_NOT_ALLOWED (`action` `reschedule`) unless the job is between
 * `unassigned` and `cooking`. Before the meat is sent the day must have a fitting kitchen
 * (§5.5, the check its days list makes: `daysWithKitchen`): DAY_FULL otherwise. The order's day moves with its place
 * in the store's day capacity and the day's window (`RescheduleOrderUseCase` with checkout's
 * checks for the order's type: DAY_FULL, DAY_NOT_AVAILABLE; its own day is DAY_NOT_AVAILABLE). Then the
 * job's `dueAt`, `dueDate` and load. Before the meat is sent (manager decision D10): the old
 * day is freed and the new day booked at its own kitchen when it still fits, else at the
 * nearest other fitting kitchen (`AssignBestKitchenUseCase`, its own tried first; a lost race
 * tries the next); the job keeps its status, an `unassigned` one takes `assign`'s
 * (`cookingJobOnAssign`), `assignedBy` `auto`, audited (`kitchens.job.assigned` /
 * `.reassigned`), `kitchen.job.assigned` to the new kitchen; no kitchen: DAY_FULL and the
 * whole move rolls back. Never back to `unassigned`. From `meat_sent` the kitchen keeps it,
 * booked even over capacity. The kept or old kitchen hears `kitchen.job.updated`. Audited
 * (`kitchens.job.rescheduled`). An Adha order (an Adha slot
 * or `orderType` `adha`) needs `slotId` (ADHA_SLOT_REQUIRED `missing`), any other refuses
 * one (`notAdhaCart`), before any write; the order moves with the season's request
 * (`cookingRescheduleRequestOf`) from its slot to `slotId`, its own day allowed in
 * another slot (its own slot: RESCHEDULE_SAME_DAY; the kitchen and its load stay), all in this transaction.
 */
@Injectable()
export class RescheduleCookingJobUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'findById' | 'lockForWrite' | 'update'
    >,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<
      CookingKitchens,
      'bookOverCapacity' | 'free'
    >,
    @Inject(AssignBestKitchenUseCase)
    private readonly assignBest: Pick<AssignBestKitchenUseCase, 'execute'>,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(RescheduleOrderUseCase)
    private readonly moveOrder: Pick<RescheduleOrderUseCase, 'execute'>,
    @Inject(FindKitchenDaysUseCase)
    private readonly kitchenDays: Pick<
      FindKitchenDaysUseCase,
      'daysWithKitchen'
    >,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    id: string,
    date: string,
    adminId: string,
    slotId: string | null = null,
  ): Promise<AdminCookingJobView> {
    return this.transactions.run(async () => {
      const seen = await this.jobs.findById(id);
      if (seen === null) throw new AppError(ErrorCode.NOT_FOUND);
      const order = await this.lockOrder.execute(seen.orderId);
      const job = await this.jobs.lockForWrite(id);
      if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
      assertCookingJobAction(job.status, 'reschedule');
      const adha = isAdhaOrder(order);
      if (adha !== (slotId !== null)) {
        throw new AppError(ErrorCode.ADHA_SLOT_REQUIRED, {
          details: { reason: adha ? 'missing' : 'notAdhaCart' },
        });
      }
      // ASSUMPTION: the contract lists no RESCHEDULE_SAME_DAY here; its own day is not open.
      // An Adha order may keep its day in another slot (RescheduleOrderUseCase decides).
      if (!adha && date === order.fulfilmentDate)
        throw new AppError(ErrorCode.DAY_NOT_AVAILABLE);
      const meatAtKitchen = MEAT_AT_KITCHEN_STATUSES.includes(job.status);
      // An assigned job kept on its own day (an Adha slot move) keeps its load: no fit to check,
      // or its own booking would count against it.
      const sameDay = job.kitchen !== null && date === job.dueDate;
      if (!meatAtKitchen && !sameDay) {
        const open = await this.kitchenDays.daysWithKitchen({
          dishes: job.items,
          point: job.order.location,
          dates: [date],
        });
        if (!open.has(date)) throw new AppError(ErrorCode.DAY_FULL);
      }
      const moved = await this.moveOrder.execute(
        order,
        date,
        slotId,
        cookingRescheduleRequestOf(order, job.items),
      );
      const { updated, assignment } = await this.moveJob(
        job,
        moved.fulfilmentDate,
        dueAtOf(moved.fulfilmentDate, moved.window),
        meatAtKitchen,
        adminId,
      );
      await this.audit.write({
        actorId: adminId,
        ...COOKING_AUDIT.jobRescheduled,
        entityId: job.id,
        entityLabel: job.order.number,
        metadata: {
          orderId: job.orderId,
          fromDate: job.dueDate,
          toDate: moved.fulfilmentDate,
        },
      });
      // After the reschedule it comes from: the timeline reads them in this order (QA K-4).
      if (assignment !== null) await this.audit.write(assignment);
      const [view] = await this.present.admin([updated]);
      if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      return view;
    });
  }

  /** The job's day, due time, load and kitchen (§3, D10), and the audit of a new kitchen to write. */
  private async moveJob(
    job: CookingJob,
    dueDate: string,
    dueAt: Date,
    meatAtKitchen: boolean,
    adminId: string,
  ): Promise<{
    updated: CookingJob;
    assignment: Parameters<AuditLogWriter['write']>[0] | null;
  }> {
    const previous = job.kitchen;
    if (meatAtKitchen || (previous !== null && dueDate === job.dueDate)) {
      return {
        updated: await this.keepKitchen(job, dueDate, dueAt, meatAtKitchen),
        assignment: null,
      };
    }
    const free = async () => {
      if (previous !== null) {
        await this.kitchens.free(previous.id, job.dueDate, job.quantity);
      }
    };
    // The earlier day's row first, as the order's own day capacity does.
    const freeFirst = dueDate > job.dueDate;
    if (freeFirst) await free();
    const kitchen = await this.assignBest.execute(
      await kitchenNeedOf(job, this.coverage),
      dueDate,
      previous?.id ?? null,
    );
    // Taken since the day check: the transaction rolls back, nothing moves.
    if (kitchen === null) throw new AppError(ErrorCode.DAY_FULL);
    if (!freeFirst) await free();
    if (kitchen.id === previous?.id) {
      notifyKitchen(this.realtime, kitchen.id, 'updated', job.id);
      return {
        updated: await this.jobs.update(job.id, { dueAt, dueDate }),
        assignment: null,
      };
    }
    const now = this.clock.now();
    const updated = await this.jobs.update(job.id, {
      dueAt,
      dueDate,
      ...cookingJobOnAssign(job, now),
      kitchenId: kitchen.id,
      assignedBy: 'auto',
      assignedAt: now,
    });
    const assignment = {
      actorId: adminId,
      ...(previous === null
        ? COOKING_AUDIT.jobAssigned
        : COOKING_AUDIT.jobReassigned),
      entityId: job.id,
      entityLabel: job.order.number,
      metadata: {
        orderId: job.orderId,
        kitchenId: kitchen.id,
        kitchenName: kitchen.name.ar,
        assignedBy: 'auto',
        ...(previous === null ? {} : { fromKitchenId: previous.id }),
      },
    };
    notifyKitchen(this.realtime, kitchen.id, 'assigned', job.id);
    if (previous !== null) {
      notifyKitchen(this.realtime, previous.id, 'updated', job.id);
    }
    return { updated, assignment };
  }

  /**
   * The job stays at its kitchen: its meat is there (from `meat_sent`, booked over capacity,
   * never DAY_FULL because of the kitchen), or an Adha order keeps its day in another slot.
   */
  private async keepKitchen(
    job: CookingJob,
    dueDate: string,
    dueAt: Date,
    overCapacity: boolean,
  ): Promise<CookingJob> {
    const kitchen = job.kitchen;
    if (kitchen !== null) {
      notifyKitchen(this.realtime, kitchen.id, 'updated', job.id);
      if (overCapacity) {
        await this.kitchens.free(kitchen.id, job.dueDate, job.quantity);
        await this.kitchens.bookOverCapacity(kitchen.id, dueDate, job.quantity);
      }
    }
    return this.jobs.update(job.id, { dueAt, dueDate });
  }
}
