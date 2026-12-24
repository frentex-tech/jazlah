import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import type { AdminCookingJobView } from './admin-cooking-job-view.type';
import { CookingJobPresenter } from './cooking-job-presenter';

/** One cooking job for admins (contract kitchens.md §5.7); NOT_FOUND for none. Reads only. */
@Injectable()
export class GetAdminCookingJobUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findById'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
  ) {}

  async execute(id: string): Promise<AdminCookingJobView> {
    const job = await this.jobs.findById(id);
    if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
    const [view] = await this.present.admin([job]);
    if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return view;
  }
}
