import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

export function paymentProviderUnavailable(): AppError {
  return new AppError(ErrorCode.SERVICE_UNAVAILABLE);
}

/** The provider will never refund this payment (unknown, not captured, or above what is left): not retryable. */
export function paymentNotRefundable(): AppError {
  return new AppError(ErrorCode.PAYMENT_NOT_REFUNDABLE);
}
