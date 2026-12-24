import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CookingJob } from './cooking-job.type';

/** The job when it is this kitchen's (contract kitchens.md §5.8); NOT_FOUND for none, another kitchen's or an unassigned one. */
export function ownKitchenJob(
  job: CookingJob | null,
  kitchenId: string,
): CookingJob {
  if (
    job === null ||
    job.kitchen?.id !== kitchenId ||
    job.status === 'unassigned'
  ) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }
  return job;
}
