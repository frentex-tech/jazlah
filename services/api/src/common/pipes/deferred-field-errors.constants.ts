import type { FieldError } from '../errors/field-error.type';

/** The DTO classes whose field errors the pipe hands on instead of throwing (`DeferFieldErrors`). */
export const DEFERRING_DTOS = new WeakSet<object>();

/** The field errors of each deferring DTO instance the pipe passed on; read with `deferredFieldErrorsOf`. */
export const DEFERRED_FIELD_ERRORS = new WeakMap<
  object,
  readonly FieldError[]
>();
