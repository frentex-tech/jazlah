import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';

/** VALIDATION_FAILED (`endsAt`, `afterStartsAt`) unless a window that has both ends ends after it starts. */
export function assertCmsWindow(
  startsAt: Date | null,
  endsAt: Date | null,
): void {
  if (startsAt !== null && endsAt !== null && endsAt <= startsAt) {
    const details: FieldError[] = [
      { field: 'endsAt', constraints: ['afterStartsAt'] },
    ];
    throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
  }
}
