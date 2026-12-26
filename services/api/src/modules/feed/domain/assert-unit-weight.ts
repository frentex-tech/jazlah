import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedUnit } from './feed-unit.type';

/** D-2: only a bale or a bag carries a weight. VALIDATION_FAILED on `unitWeightKg` (constraint `onlyForBaleOrBag`) otherwise. */
export function assertUnitWeight(
  unit: FeedUnit,
  unitWeightKg: number | null,
): void {
  if (unitWeightKg !== null && unit !== 'bale' && unit !== 'bag') {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'unitWeightKg', constraints: ['onlyForBaleOrBag'] }],
    });
  }
}
