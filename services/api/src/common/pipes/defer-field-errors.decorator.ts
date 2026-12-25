import { DEFERRING_DTOS } from './deferred-field-errors.constants';

/**
 * Marks a body DTO whose field errors the global pipe passes on with the instance instead
 * of throwing, so the service can add its own rule errors and answer every failure in one
 * VALIDATION_FAILED (QA ADH-F5). The service must read them with `deferredFieldErrorsOf`
 * first and throw when there are any: the instance may then hold values of any type.
 */
export function DeferFieldErrors(): ClassDecorator {
  return (target) => {
    DEFERRING_DTOS.add(target);
  };
}
