import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
/** Safe transport failure; never retains a token, content or vendor response. */
export class PushError extends AppError {
  constructor(readonly retryable: boolean) {
    super(retryable ? ErrorCode.SERVICE_UNAVAILABLE : ErrorCode.INTERNAL_ERROR);
  }
}

/** Startup failure, never a customer-facing response. */
export class PushConfigurationError extends Error {
  constructor() {
    super('log push is unavailable in production; real push is PR2');
    this.name = 'PushConfigurationError';
  }
}
