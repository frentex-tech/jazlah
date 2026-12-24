import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOrderUseCase, TransitionOrderUseCase } from '@modules/orders';
import { kitchenStepTarget } from '../domain/cooking-job.state-machine';
import { ownKitchenJob } from '../domain/own-kitchen-job';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { KitchenJobView } from './kitchen-job-view.type';

/**
 * The kitchen marks its job ready (D-4, contract kitchens.md §3): `cooking` → `ready`
 * (`readyAt`), and the order moves to `ready` with actor `kitchen`, whose ready effect
 * creates the customer shipment from the kitchen (§6). The order is locked before the
 * job, as an order's own moves (confirm, cancel) lock them, so the two cannot deadlock.
 * A replay answers the job unchanged; COOKING_JOB_TRANSITION_NOT_ALLOWED from another
 * status; NOT_FOUND for another kitchen's job or an unassigned one.
 */
@Injectable()
export class MarkKitchenJobReadyUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'findById' | 'lockForWrite' | 'update'
    >,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(forwardRef(() => TransitionOrderUseCase))
    private readonly transition: Pick<TransitionOrderUseCase, 'execute'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'kitchen'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    kitchenId: string,
    userId: string,
    id: string,
  ): Promise<KitchenJobView> {
    return this.transactions.run(async () => {
      const seen = ownKitchenJob(await this.jobs.findById(id), kitchenId);
      await this.lockOrder.execute(seen.orderId);
      let job = ownKitchenJob(await this.jobs.lockForWrite(id), kitchenId);
      const to = kitchenStepTarget(job.status, 'ready');
      if (to !== null) {
        job = await this.jobs.update(job.id, {
          status: to,
          readyAt: this.clock.now(),
        });
        await this.transition.execute(job.orderId, 'ready', {
          type: 'kitchen',
          id: userId,
        });
      }
      const [view] = await this.present.kitchen([job]);
      if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      return view;
    });
  }
}
