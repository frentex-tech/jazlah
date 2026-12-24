import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { ownKitchenJob } from '../domain/own-kitchen-job';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { KitchenJobView } from './kitchen-job-view.type';

/** One of the kitchen's jobs (contract kitchens.md §5.8); NOT_FOUND for another kitchen's or an unassigned one. Reads only. */
@Injectable()
export class GetKitchenJobUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findById'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'kitchen'>,
  ) {}

  async execute(kitchenId: string, id: string): Promise<KitchenJobView> {
    const job = ownKitchenJob(await this.jobs.findById(id), kitchenId);
    const [view] = await this.present.kitchen([job]);
    if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return view;
  }
}
