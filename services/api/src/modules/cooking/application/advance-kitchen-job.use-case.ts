import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { kitchenStepTarget } from '../domain/cooking-job.state-machine';
import type { CookingJob } from '../domain/cooking-job.type';
import type { CookingJobChanges } from '../domain/cooking-job-changes.type';
import type { KitchenStep } from '../domain/kitchen-step.type';
import { ownKitchenJob } from '../domain/own-kitchen-job';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { KitchenJobView } from './kitchen-job-view.type';

/**
 * A kitchen's own step on its job (contract kitchens.md §3), under the job's lock, the
 * step being the state machine's action: `received` (`meat_sent` → `received`,
 * `meatReceivedAt`), `cooking` (`received` → `cooking`, `cookingAt`) or `start`
 * (`meat_sent` → `cooking`, both at the same instant). A replay (the job already there)
 * answers it unchanged; COOKING_JOB_TRANSITION_NOT_ALLOWED from another status;
 * NOT_FOUND for another kitchen's job or an unassigned one.
 */
@Injectable()
export class AdvanceKitchenJobUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'lockForWrite' | 'update'
    >,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'kitchen'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    kitchenId: string,
    id: string,
    step: KitchenStep,
  ): Promise<KitchenJobView> {
    return this.transactions.run(async () => {
      let job: CookingJob = ownKitchenJob(
        await this.jobs.lockForWrite(id),
        kitchenId,
      );
      const to = kitchenStepTarget(job.status, step);
      if (to !== null) {
        const now = this.clock.now();
        const stamps: CookingJobChanges =
          step === 'received'
            ? { meatReceivedAt: now }
            : step === 'cooking'
              ? { cookingAt: now }
              : { meatReceivedAt: now, cookingAt: now };
        job = await this.jobs.update(job.id, { status: to, ...stamps });
      }
      const [view] = await this.present.kitchen([job]);
      if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      return view;
    });
  }
}
