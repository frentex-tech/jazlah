import type { FieldError } from '../errors/field-error.type';
import { DEFERRED_FIELD_ERRORS } from './deferred-field-errors.constants';

/** The field errors the pipe passed on with a `DeferFieldErrors` DTO; empty when it was valid. */
export function deferredFieldErrorsOf(dto: object): readonly FieldError[] {
  return DEFERRED_FIELD_ERRORS.get(dto) ?? [];
}
