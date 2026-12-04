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
  constructor(message: string) {
    super(message);
    this.name = 'PushConfigurationError';
  }
}
