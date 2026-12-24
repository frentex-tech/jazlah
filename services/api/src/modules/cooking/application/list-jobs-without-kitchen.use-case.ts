import { Inject, Injectable } from '@nestjs/common';
import { CoverageService } from '@modules/coverage';
import type { CookingJob } from '../domain/cooking-job.type';
import type { CookingKitchen } from '../domain/cooking-kitchen.type';
import { evaluateKitchens } from '../domain/evaluate-kitchens';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';
import { kitchenNeedOf } from './kitchen-need-of';

/**
 * The `unassigned` jobs due on these days that no kitchen can take right now (contract
 * kitchens.md §5.7 `noKitchen`, §7 the admin alert): none of them is `available` (§3.1).
 * Reads only.
 */
@Injectable()
export class ListJobsWithoutKitchenUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'unassignedOn'>,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'listOn'>,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
  ) {}

  async execute(dates: readonly string[]): Promise<CookingJob[]> {
    const jobs = await this.jobs.unassignedOn(dates);
    const kitchensOn = new Map<string, Promise<CookingKitchen[]>>();
    const blocked = await Promise.all(
      jobs.map(async (job) => {
        let kitchens = kitchensOn.get(job.dueDate);
        if (kitchens === undefined) {
          kitchens = this.kitchens.listOn(job.dueDate);
          kitchensOn.set(job.dueDate, kitchens);
        }
        const need = await kitchenNeedOf(job, this.coverage);
        return !evaluateKitchens(await kitchens, need).some(
          (fit) => fit.available,
        );
      }),
    );
    return jobs.filter((_, index) => blocked[index]);
  }
}
