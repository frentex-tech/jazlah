import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { ListJobsWithoutKitchenUseCase } from './list-jobs-without-kitchen.use-case';

/**
 * The admin overview's `attention.cookingJobsWithoutKitchen` (contract kitchens.md §7):
 * the unassigned jobs due today or tomorrow (Riyadh) that no kitchen can take now; 0
 * while the `kitchens` flag is off. Reads only.
 */
@Injectable()
export class CountCookingJobsWithoutKitchenUseCase {
  constructor(
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(ListJobsWithoutKitchenUseCase)
    private readonly withoutKitchen: Pick<
      ListJobsWithoutKitchenUseCase,
      'execute'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    if (!(await this.flags.isEnabled('kitchens'))) return 0;
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const jobs = await this.withoutKitchen.execute([
      today,
      RiyadhCalendar.addDays(today, 1),
    ]);
    return jobs.length;
  }
}
