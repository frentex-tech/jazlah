import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CoverageService } from '@modules/coverage';
import { evaluateKitchens } from '../domain/evaluate-kitchens';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';
import type { CookingJobCandidateView } from './cooking-job-candidate-view.type';
import { kitchenNeedOf } from './kitchen-need-of';

/**
 * The «إسناد يدوي» picker (contract kitchens.md §5.7): every active or paused kitchen
 * with its capacity left on the job's day, whether it serves the address zone and cooks
 * the dishes, its distance, and whether it is available (§3.1); available ones first,
 * then nearest. NOT_FOUND for an unknown job. Reads only.
 */
@Injectable()
export class ListCookingJobCandidatesUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findById'>,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'listOn'>,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
  ) {}

  async execute(id: string): Promise<CookingJobCandidateView[]> {
    const job = await this.jobs.findById(id);
    if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
    const [kitchens, need] = await Promise.all([
      this.kitchens.listOn(job.dueDate),
      kitchenNeedOf(job, this.coverage),
    ]);
    // A stable sort keeps the nearest-first order within each group.
    return evaluateKitchens(kitchens, need)
      .sort((a, b) => Number(b.available) - Number(a.available))
      .map((fit) => ({
        kitchenId: fit.kitchen.id,
        name: fit.kitchen.name,
        status: fit.kitchen.status,
        remaining: fit.remaining,
        servesZone: fit.servesZone,
        cooksDishes: fit.cooksDishes,
        distanceKm: fit.distanceKm,
        available: fit.available,
      }));
  }
}
