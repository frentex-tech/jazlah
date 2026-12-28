import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';

/** VALIDATION_FAILED with these field errors (one entry per bad field). */
export function refuseVisitFields(details: readonly FieldError[]): never {
  throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
}
