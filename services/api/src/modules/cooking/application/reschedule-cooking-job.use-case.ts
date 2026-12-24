import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { LockOrderUseCase, RescheduleOrderUseCase } from '@modules/orders';
import { COOKING_AUDIT } from '../domain/cooking-audit-actions.constants';
import { assertCookingJobAction } from '../domain/cooking-job.state-machine';
import type { CookingJob } from '../domain/cooking-job.type';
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
import { dueAtOf } from './due-at-of';
import { FindKitchenDaysUseCase } from './find-kitchen-days.use-case';
import { notifyKitchen } from './notify-kitchen';

/** The meat is at (or on its way to) the kitchen: it keeps the job, over capacity if need be. */
const MEAT_AT_KITCHEN: readonly CookingJobStatus[] = [
  'meat_sent',
  'received',
  'cooking',
];

/**
 * An admin moves a cooking job, and its order, to another Riyadh day (contract
 * kitchens.md §3, §5.7), in one transaction: the order's lock, then the job's.
 * COOKING_JOB_TRANSITION_NOT_ALLOWED (`action` `reschedule`) unless the job is between
 * `unassigned` and `cooking`. Before the meat is sent the day must have a fitting kitchen
 * (§5.5, as checkout's days): DAY_FULL otherwise. The order's day moves with its place
 * in the store's day capacity and the day's window (`RescheduleOrderUseCase` with checkout's
 * checks for the order's type: DAY_FULL, DAY_NOT_AVAILABLE; its own day is DAY_NOT_AVAILABLE). Then the
 * job's `dueAt`, `dueDate` and load: an assigned job (or one whose meat is being
 * prepared) books its kitchen's new day and frees the old one; a full new day frees the
 * load and sends the job back to `unassigned` (the alert counts it). From `meat_sent` the kitchen keeps it, booked even over
 * capacity. The kitchen hears `kitchen.job.updated`. Audited (`kitchens.job.rescheduled`). ASSUMPTION: a job back to `unassigned`
 * is not auto-assigned again (§7: no retry, assigned by hand).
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
      'book' | 'bookOverCapacity' | 'free'
    >,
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
  ) {}

  execute(
    id: string,
    date: string,
    adminId: string,
  ): Promise<AdminCookingJobView> {
    return this.transactions.run(async () => {
      const seen = await this.jobs.findById(id);
      if (seen === null) throw new AppError(ErrorCode.NOT_FOUND);
      const order = await this.lockOrder.execute(seen.orderId);
      const job = await this.jobs.lockForWrite(id);
      if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
      assertCookingJobAction(job.status, 'reschedule');
      // ASSUMPTION: the contract lists no RESCHEDULE_SAME_DAY here; its own day is not open.
      if (date === order.fulfilmentDate)
        throw new AppError(ErrorCode.DAY_NOT_AVAILABLE);
      const meatAtKitchen = MEAT_AT_KITCHEN.includes(job.status);
      if (!meatAtKitchen) {
        const open = await this.kitchenDays.daysWithKitchen({
          dishes: job.items,
          point: job.order.location,
          dates: [date],
        });
        if (!open.has(date)) throw new AppError(ErrorCode.DAY_FULL);
      }
      const moved = await this.moveOrder.execute(order, date, null, {
        vendorId: order.vendorId,
        method: 'delivery',
        // A cooking order has one type (D-2); `mixed` is not reachable from kitchens.
        orderTypes:
          order.orderType === 'mixed' ? ['cooked'] : [order.orderType],
      });
      const updated = await this.moveJob(
        job,
        moved.fulfilmentDate,
        dueAtOf(moved.fulfilmentDate, moved.window),
        meatAtKitchen,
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
      const [view] = await this.present.admin([updated]);
      if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      return view;
    });
  }

  /** The job's day, due time and load (§3). */
  private async moveJob(
    job: CookingJob,
    dueDate: string,
    dueAt: Date,
    meatAtKitchen: boolean,
  ): Promise<CookingJob> {
    const kitchen = job.kitchen;
    if (kitchen === null) {
      return this.jobs.update(job.id, { dueAt, dueDate });
    }
    notifyKitchen(this.realtime, kitchen.id, 'updated', job.id);
    const free = () =>
      this.kitchens.free(kitchen.id, job.dueDate, job.quantity);
    if (meatAtKitchen) {
      await free();
      await this.kitchens.bookOverCapacity(kitchen.id, dueDate, job.quantity);
      return this.jobs.update(job.id, { dueAt, dueDate });
    }
    const book = () => this.kitchens.book(kitchen.id, dueDate, job.quantity);
    // The earlier day's row first, as the order's own day capacity does.
    let booked: boolean;
    if (dueDate < job.dueDate) {
      booked = await book();
      await free();
    } else {
      await free();
      booked = await book();
    }
    if (booked) {
      return this.jobs.update(job.id, { dueAt, dueDate });
    }
    return this.jobs.update(job.id, {
      dueAt,
      dueDate,
      status: 'unassigned',
      kitchenId: null,
      assignedBy: null,
    });
  }
}
